// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

contract PoliticalParty is Ownable {
    struct Party {
        uint256 id;
        string name;
        string acronym;
        string logoUrl;
        string representative;
        uint256 foundationDate;
    }
    
    mapping(uint256 => Party) public parties;
    uint256 public nextPartyId = 1;
    
    event PartyRegistered(uint256 indexed id, string name, string acronym);
    
    constructor() Ownable(msg.sender) {}
    
    function registerParty(
        string memory _name,
        string memory _acronym,
        string memory _logoUrl,
        string memory _representative,
        uint256 _foundationDate
    ) external onlyOwner {
        parties[nextPartyId] = Party({
            id: nextPartyId,
            name: _name,
            acronym: _acronym,
            logoUrl: _logoUrl,
            representative: _representative,
            foundationDate: _foundationDate
        });
        emit PartyRegistered(nextPartyId, _name, _acronym);
        nextPartyId++;
    }

    function getParty(uint256 _id) external view returns (Party memory) {
        require(_id > 0 && _id < nextPartyId, "Party does not exist");
        return parties[_id];
    }
}
