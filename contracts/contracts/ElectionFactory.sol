// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./VotingContract.sol";
import "./Candidate.sol";

contract ElectionFactory is Ownable {
    
    struct ElectionInfo {
        uint256 id;
        address contractAddress;
        string title;
        uint256 startTime;
        uint256 endTime;
    }

    uint256 public nextElectionId = 1;
    mapping(uint256 => ElectionInfo) public elections;
    
    address public candidateRegistryAddress;

    event ElectionCreated(uint256 indexed id, address contractAddress, string title);

    constructor(address _candidateRegistryAddress) Ownable(msg.sender) {
        candidateRegistryAddress = _candidateRegistryAddress;
    }

    function createElection(
        string memory _title,
        bytes32 _merkleRoot,
        uint256 _startTime,
        uint256 _endTime
    ) external onlyOwner {
        require(_endTime > _startTime, "Invalid time range");
        require(_startTime >= block.timestamp, "Start time must be in future");

        VotingContract newElection = new VotingContract(
            nextElectionId,
            _title,
            _merkleRoot,
            _startTime,
            _endTime,
            candidateRegistryAddress
        );

        // Transfer ownership of the new election to the factory owner
        newElection.transferOwnership(owner());

        elections[nextElectionId] = ElectionInfo({
            id: nextElectionId,
            contractAddress: address(newElection),
            title: _title,
            startTime: _startTime,
            endTime: _endTime
        });

        emit ElectionCreated(nextElectionId, address(newElection), _title);
        nextElectionId++;
    }

    function getElection(uint256 _id) external view returns (ElectionInfo memory) {
        require(_id > 0 && _id < nextElectionId, "Election does not exist");
        return elections[_id];
    }
}
