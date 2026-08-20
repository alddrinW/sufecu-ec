// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ResultsAnchor
 * @dev This contract is deployed on Polygon (Public Network) to anchor the Merkle Root of the results from the private network.
 */
contract ResultsAnchor is Ownable {
    
    struct Anchor {
        uint256 electionId;
        bytes32 resultsMerkleRoot;
        uint256 timestamp;
        string ipfsReportUrl; // Optional URL to a detailed JSON report stored on IPFS
    }

    // electionId => Anchor
    mapping(uint256 => Anchor) public anchoredResults;
    
    event ResultsAnchored(uint256 indexed electionId, bytes32 resultsMerkleRoot, uint256 timestamp);

    constructor() Ownable(msg.sender) {}

    /**
     * @dev Anchors the final Merkle root of the election results. Only callable by the multisig or owner.
     * @param _electionId The ID of the election.
     * @param _resultsMerkleRoot The Merkle root of the final results.
     * @param _ipfsReportUrl An IPFS CID/URL pointing to the full results JSON.
     */
    function anchorResults(
        uint256 _electionId,
        bytes32 _resultsMerkleRoot,
        string memory _ipfsReportUrl
    ) external onlyOwner {
        require(anchoredResults[_electionId].timestamp == 0, "Results already anchored for this election");
        
        anchoredResults[_electionId] = Anchor({
            electionId: _electionId,
            resultsMerkleRoot: _resultsMerkleRoot,
            timestamp: block.timestamp,
            ipfsReportUrl: _ipfsReportUrl
        });

        emit ResultsAnchored(_electionId, _resultsMerkleRoot, block.timestamp);
    }
}
