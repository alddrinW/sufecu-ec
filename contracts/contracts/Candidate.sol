// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./PoliticalParty.sol";

contract Candidate is Ownable {
    struct CandidateInfo {
        uint256 id;
        string fullName;
        bytes32 idHash; // Hash of candidate's real ID for privacy/verification
        uint256 partyId;
        string vicepresident;
        string photoUrl;
        string planUrl;
    }
    
    mapping(uint256 => CandidateInfo) public candidates;
    uint256 public nextCandidateId = 1;
    PoliticalParty public partyRegistry;
    
    event CandidateRegistered(uint256 indexed id, string fullName, uint256 partyId);
    
    constructor(address _partyRegistryAddress) Ownable(msg.sender) {
        partyRegistry = PoliticalParty(_partyRegistryAddress);
    }
    
    function registerCandidate(
        string memory _fullName,
        bytes32 _idHash,
        uint256 _partyId,
        string memory _vicepresident,
        string memory _photoUrl,
        string memory _planUrl
    ) external onlyOwner {
        // Validate party exists
        require(_partyId > 0 && _partyId < partyRegistry.nextPartyId(), "Party does not exist");
        
        candidates[nextCandidateId] = CandidateInfo({
            id: nextCandidateId,
            fullName: _fullName,
            idHash: _idHash,
            partyId: _partyId,
            vicepresident: _vicepresident,
            photoUrl: _photoUrl,
            planUrl: _planUrl
        });
        emit CandidateRegistered(nextCandidateId, _fullName, _partyId);
        nextCandidateId++;
    }

    function getCandidate(uint256 _id) external view returns (CandidateInfo memory) {
        require(_id > 0 && _id < nextCandidateId, "Candidate does not exist");
        return candidates[_id];
    }
}
