import { Request, Response } from 'express';
import { prisma } from '../index';
import { ethers } from 'ethers';

export const getParties = async (req: Request, res: Response) => {
    try {
        const parties = await prisma.politicalParty.findMany({
            include: {
                candidates: true
            }
        });
        res.status(200).json(parties);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

export const getCandidates = async (req: Request, res: Response) => {
    try {
        const candidates = await prisma.candidate.findMany({
            include: {
                party: true
            }
        });
        res.status(200).json(candidates);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

export const getElectionResults = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const election = await prisma.election.findUnique({
            where: { id: parseInt(id) }
        });

        if (!election) {
            return res.status(404).json({ error: "Election not found" });
        }

        // Ideally, we fetch results from the blockchain for transparency,
        // but since we are asked to cache metadata or the election is closed,
        // we can return the blockchain query directly via ethers.js.

        const candidates = await prisma.candidate.findMany();

        let results: any[] = [];

        if (election.contractAddress) {
            try {
                const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
                const abi = [
                    "function getVoteCount(uint256 _candidateId) external view returns (uint256)"
                ];
                const contract = new ethers.Contract(election.contractAddress, abi, provider);

                results = await Promise.all(candidates.map(async (candidate: any) => {
                    try {
                        const count = await contract.getVoteCount(candidate.id);
                        return {
                            candidateId: candidate.id,
                            candidateName: candidate.fullName,
                            partyId: candidate.partyId,
                            votes: Number(count)
                        };
                    } catch (err) {
                        return {
                            candidateId: candidate.id,
                            candidateName: candidate.fullName,
                            partyId: candidate.partyId,
                            votes: candidate.votes // Fallback to DB
                        };
                    }
                }));
            } catch (err) {
                console.error("Blockchain error reading results, falling back to DB");
            }
        }

        if (results.length === 0) {
            results = candidates.map((candidate: any) => ({
                candidateId: candidate.id,
                candidateName: candidate.fullName,
                partyId: candidate.partyId,
                votes: candidate.votes || 0
            }));
        }

        const provinceVotes: any[] = await (prisma.provinceVote as any).findMany({
            where: { electionId: election.id },
            include: {
                candidate: {
                    include: { party: true }
                }
            }
        });

        // Group by province
        const provinceResults: Record<string, any[]> = {};
        for (const pv of provinceVotes) {
            if (!provinceResults[pv.province]) {
                provinceResults[pv.province] = [];
            }
            provinceResults[pv.province].push({
                candidateId: pv.candidateId,
                candidateName: pv.candidate.fullName,
                partyId: pv.candidate.partyId,
                partyName: pv.candidate.party.name,
                partyAcronym: pv.candidate.party.acronym,
                partyColor: pv.candidate.party.color,
                votes: pv.votes
            });
        }

        res.status(200).json({
            electionId: election.id,
            title: election.title,
            isClosed: election.isClosed,
            results,
            provinceResults
        });

    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

export const getElections = async (req: Request, res: Response) => {
    try {
        const elections = await prisma.election.findMany({
            orderBy: {
                createdAt: 'desc'
            }
        });
        res.status(200).json(elections);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};
