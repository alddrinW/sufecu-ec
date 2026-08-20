import { expect } from "chai";
import { ethers } from "hardhat";
import { StandardMerkleTree } from "@openzeppelin/merkle-tree";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("E-Voting System", function () {
    let partyRegistry: any;
    let candidateRegistry: any;
    let electionFactory: any;
    let votingContract: any;
    let resultsAnchor: any;

    let owner: SignerWithAddress;
    let relayer: SignerWithAddress;
    let voter1: SignerWithAddress;
    let voter2: SignerWithAddress;
    let unauthorizedVoter: SignerWithAddress;

    let merkleTree: StandardMerkleTree<[string]>;
    let merkleRoot: string;

    const electionTitle = "Elecciones Presidenciales 2026";
    let startTime: number;
    let endTime: number;

    before(async function () {
        [owner, relayer, voter1, voter2, unauthorizedVoter] = await ethers.getSigners();

        // Create Merkle Tree
        // Leaves are the addresses of authorized voters
        const leaves = [
            [voter1.address],
            [voter2.address]
        ];
        merkleTree = StandardMerkleTree.of(leaves, ["address"]);
        merkleRoot = merkleTree.root;

        const currentBlock = await ethers.provider.getBlock("latest");
        startTime = currentBlock!.timestamp + 10;
        endTime = startTime + 3600; // 1 hour duration
    });

    it("should deploy contracts", async function () {
        const PartyFactory = await ethers.getContractFactory("PoliticalParty");
        partyRegistry = await PartyFactory.deploy();

        const CandidateFactory = await ethers.getContractFactory("Candidate");
        candidateRegistry = await CandidateFactory.deploy(await partyRegistry.getAddress());

        const ElectionFactoryFactory = await ethers.getContractFactory("ElectionFactory");
        electionFactory = await ElectionFactoryFactory.deploy(await candidateRegistry.getAddress());

        const AnchorFactory = await ethers.getContractFactory("ResultsAnchor");
        resultsAnchor = await AnchorFactory.deploy();

        expect(await partyRegistry.getAddress()).to.be.properAddress;
    });

    it("should register a political party", async function () {
        await partyRegistry.registerParty(
            "Partido Democrata",
            "PD",
            "ipfs://logo",
            "Juan Perez",
            Date.now()
        );

        const party = await partyRegistry.getParty(1);
        expect(party.name).to.equal("Partido Democrata");
    });

    it("should register a candidate", async function () {
        const idHash = ethers.keccak256(ethers.toUtf8Bytes("0102030405"));
        await candidateRegistry.registerCandidate(
            "Candidato Uno",
            idHash,
            1,
            "Vicepresidente Uno",
            "ipfs://photo",
            "ipfs://plan"
        );

        const candidate = await candidateRegistry.getCandidate(1);
        expect(candidate.fullName).to.equal("Candidato Uno");
        expect(candidate.partyId).to.equal(1);
    });

    it("should create an election", async function () {
        const tx = await electionFactory.createElection(
            electionTitle,
            merkleRoot,
            startTime,
            endTime
        );
        const receipt = await tx.wait();

        const electionInfo = await electionFactory.getElection(1);
        expect(electionInfo.title).to.equal(electionTitle);

        const VotingContractFactory = await ethers.getContractFactory("VotingContract");
        votingContract = VotingContractFactory.attach(electionInfo.contractAddress);
    });

    it("should allow an authorized voter to cast a vote via relayer", async function () {
        // Fast forward time to start the election
        await ethers.provider.send("evm_setNextBlockTimestamp", [startTime + 1]);
        await ethers.provider.send("evm_mine", []);

        const candidateId = 1;
        const electionId = 1;

        // Voter 1 signs the vote (candidateId)
        // MessageHash corresponds to keccak256(abi.encodePacked(electionId, candidateId))
        const messageHash = ethers.solidityPackedKeccak256(["uint256", "uint256"], [electionId, candidateId]);
        const signature = await voter1.signMessage(ethers.getBytes(messageHash));

        // Get Merkle Proof
        const proof = merkleTree.getProof([voter1.address]);

        // Relayer submits the transaction
        const tx = await votingContract.connect(relayer).castVote(
            candidateId,
            voter1.address,
            signature,
            proof
        );
        await tx.wait();

        const count = await votingContract.getVoteCount(candidateId);
        expect(count).to.equal(1);
        expect(await votingContract.hasVoted(voter1.address)).to.be.true;
    });

    it("should reject double voting", async function () {
        const candidateId = 1;
        const electionId = 1;

        const messageHash = ethers.solidityPackedKeccak256(["uint256", "uint256"], [electionId, candidateId]);
        const signature = await voter1.signMessage(ethers.getBytes(messageHash));
        const proof = merkleTree.getProof([voter1.address]);

        await expect(
            votingContract.connect(relayer).castVote(candidateId, voter1.address, signature, proof)
        ).to.be.revertedWith("Voter has already voted");
    });

    it("should reject unauthorized voters", async function () {
        const candidateId = 1;
        const electionId = 1;

        const messageHash = ethers.solidityPackedKeccak256(["uint256", "uint256"], [electionId, candidateId]);
        const signature = await unauthorizedVoter.signMessage(ethers.getBytes(messageHash));
        
        // Provide a fake proof or try to reuse voter1's proof
        const fakeProof = merkleTree.getProof([voter1.address]); // valid proof for voter1, but signature is from unauthorizedVoter

        await expect(
            votingContract.connect(relayer).castVote(candidateId, unauthorizedVoter.address, signature, fakeProof)
        ).to.be.revertedWith("Invalid Merkle Proof: Voter not authorized");
    });

    it("should allow admin to anchor results", async function () {
        const fakeResultsRoot = ethers.keccak256(ethers.toUtf8Bytes("results"));
        
        await resultsAnchor.connect(owner).anchorResults(
            1,
            fakeResultsRoot,
            "ipfs://results"
        );

        const anchor = await resultsAnchor.anchoredResults(1);
        expect(anchor.resultsMerkleRoot).to.equal(fakeResultsRoot);
    });
});
