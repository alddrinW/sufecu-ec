// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import "./Candidate.sol";

contract VotingContract is Ownable {
    using ECDSA for bytes32;

    uint256 public electionId;
    string public title;
    bytes32 public merkleRoot; // Root of the authorized voters' addresses
    
    uint256 public startTime;
    uint256 public endTime;
    bool public isClosed;

    Candidate public candidateRegistry;

    // voterAddress => bool
    mapping(address => bool) public hasVoted;
    
    // candidateId => vote count
    mapping(uint256 => uint256) public voteCounts;
    uint256 public totalVotes;

    event VoteCast(address indexed voter, uint256 indexed candidateId, uint256 timestamp);
    event ElectionClosed(uint256 timestamp);

    constructor(
        uint256 _electionId,
        string memory _title,
        bytes32 _merkleRoot,
        uint256 _startTime,
        uint256 _endTime,
        address _candidateRegistryAddress
    ) Ownable(msg.sender) {
        electionId = _electionId;
        title = _title;
        merkleRoot = _merkleRoot;
        startTime = _startTime;
        endTime = _endTime;
        candidateRegistry = Candidate(_candidateRegistryAddress);
    }

    modifier onlyActive() {
        require(block.timestamp >= startTime, "Election has not started");
        require(block.timestamp <= endTime, "Election has ended");
        require(!isClosed, "Election is manually closed");
        _;
    }

    /**
     * @dev Cast a vote via a relayer. The voter signs their vote using their private key.
     * @param _candidateId The ID of the candidate being voted for.
     * @param _voterAddress The address of the voter (must be in the Merkle Tree).
     * @param _signature The signature of the vote.
     * @param _merkleProof The proof that _voterAddress is in the Merkle Tree.
     */
    function castVote(
        uint256 _candidateId,
        address _voterAddress,
        bytes memory _signature,
        bytes32[] calldata _merkleProof
    ) external onlyActive {
        require(!hasVoted[_voterAddress], "Voter has already voted");
        
        // Verify Candidate exists
        require(_candidateId > 0 && _candidateId < candidateRegistry.nextCandidateId(), "Invalid candidate");

        // Verify Merkle Proof
        bytes32 leaf = keccak256(bytes.concat(keccak256(abi.encode(_voterAddress))));
        require(MerkleProof.verify(_merkleProof, merkleRoot, leaf), "Invalid Merkle Proof: Voter not authorized");

        // Verify Signature
        // Message is: hash(electionId, candidateId)
        bytes32 messageHash = keccak256(abi.encodePacked(electionId, _candidateId));
        bytes32 ethSignedMessageHash = MessageHashUtils.toEthSignedMessageHash(messageHash);
        address recoveredAddress = ECDSA.recover(ethSignedMessageHash, _signature);
        
        require(recoveredAddress == _voterAddress, "Invalid signature");

        // Record vote
        hasVoted[_voterAddress] = true;
        voteCounts[_candidateId]++;
        totalVotes++;

        emit VoteCast(_voterAddress, _candidateId, block.timestamp);
    }

    function closeElection() external onlyOwner {
        isClosed = true;
        emit ElectionClosed(block.timestamp);
    }

    function getVoteCount(uint256 _candidateId) external view returns (uint256) {
        return voteCounts[_candidateId];
    }
}
