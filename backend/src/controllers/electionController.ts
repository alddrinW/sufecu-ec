import { Request, Response } from 'express';
import { prisma } from '../index';
import { ethers } from 'ethers';
import { StandardMerkleTree } from '@openzeppelin/merkle-tree';
import { sendVotingReceipt } from '../utils/mailer';

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || "http://127.0.0.1:8545");
const relayerWallet = new ethers.Wallet(process.env.RELAYER_PRIVATE_KEY || "", provider);

const votingAbi = [
    "function castVote(uint256 _candidateId, address _voterAddress, bytes memory _signature, bytes32[] calldata _merkleProof) external",
    "function hasVoted(address voter) external view returns (bool)",
    "function isClosed() external view returns (bool)"
];

export const castVote = async (req: Request, res: Response) => {
    try {
        const { id } = req.params; // electionId
        const { candidateId, idNumber, accessCode, email } = req.body;

        const election = await prisma.election.findUnique({
            where: { id: parseInt(id) },
            include: { voters: true }
        });

        if (!election) {
            return res.status(404).json({ error: "Election not found or not active" });
        }

        // Verify if voter is authorized in the database using ID and PIN
        const voter = election.voters.find((v: { idNumber: string; accessCode: string; }) => v.idNumber === idNumber && v.accessCode === accessCode);
        if (!voter) {
            return res.status(403).json({ error: "Credenciales inválidas o no estás en el padrón electoral" });
        }

        if (voter.hasVoted) {
            return res.status(400).json({ error: "Ya has emitido tu voto en esta elección" });
        }

        // Reconstruct Merkle Tree to get proof
        const leaves = election.voters.map((v: { address: any; }) => [v.address]);
        const tree = StandardMerkleTree.of(leaves, ["address"]);
        const proof = tree.getProof([voter.address]);

        // Generate the Signature on behalf of the voter using their custodial private key
        const voterWallet = new ethers.Wallet(voter.privateKey);
        
        // Smart contract expects hash(electionId, candidateId)
        // Keccak256(abi.encodePacked(electionId, candidateId))
        const messageHash = ethers.solidityPackedKeccak256(
            ["uint256", "uint256"],
            [election.id, candidateId]
        );
        const signature = await voterWallet.signMessage(ethers.getBytes(messageHash));

        let txHash = "";

        if (election.contractAddress) {
            try {
                // Send transaction to the blockchain using the relayer
                const votingContract = new ethers.Contract(election.contractAddress, votingAbi, relayerWallet);

                // Ensure not voted on-chain
                const hasVotedOnChain = await votingContract.hasVoted(voter.address);
                if (hasVotedOnChain) {
                    console.warn(`Voter ${voter.address} already voted on-chain`);
                } else {
                    const tx = await votingContract.castVote(
                        candidateId,
                        voter.address,
                        signature,
                        proof
                    );
                    txHash = tx.hash;
                    console.log("\n=======================================================");
                    console.log(`✅ VOTO REGISTRADO EN BLOCKCHAIN!`);
                    console.log(`🔗 Tx Hash Real: ${txHash}`);
                    console.log("=======================================================\n");
                    await tx.wait(); // Wait for confirmation
                }
            } catch (blockchainError) {
                console.error("Blockchain execution failed, continuing with DB update:", blockchainError);
            }
        }

        // Update database status and increment candidate votes
        await prisma.$transaction([
            prisma.voter.update({
                where: { id: voter.id },
                data: { hasVoted: true }
            }),
            prisma.candidate.update({
                where: { id: candidateId },
                data: { votes: { increment: 1 } }
            }),
            prisma.provinceVote.upsert({
                where: {
                    candidateId_province_electionId: {
                        candidateId: candidateId,
                        province: voter.province,
                        electionId: election.id
                    }
                },
                update: {
                    votes: { increment: 1 }
                },
                create: {
                    candidateId: candidateId,
                    province: voter.province,
                    electionId: election.id,
                    votes: 1
                }
            })
        ]);

        // Send email receipt if email provided
        if (email) {
            const finalTxHash = txHash || "Pendiente-en-blockchain";
            // We run it asynchronously so it doesn't block the API response
            sendVotingReceipt(email, finalTxHash, election.title, voter.idNumber, voter.fullName || '', voter.address).catch(err => {
                console.error("Failed to send voting receipt:", err);
            });
        }

        res.status(200).json({
            message: "Vote cast successfully",
            txHash
        });

    } catch (error: any) {
        console.error("Relayer error:", error);
        res.status(500).json({ error: error.message });
    }
};

export const getVotingStatus = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const election = await prisma.election.findUnique({
            where: { id: parseInt(id) }
        });

        res.status(200).json(election);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};
