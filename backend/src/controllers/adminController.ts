import { Request, Response } from 'express';
import { prisma } from '../index';
import { StandardMerkleTree } from '@openzeppelin/merkle-tree';
import fs from 'fs';
import { parse } from 'csv-parse';
import { ethers } from 'ethers';

export const createParty = async (req: Request, res: Response) => {
    try {
        const { name, acronym, representative, foundationDate } = req.body;
        const file = req.file;

        const party = await prisma.politicalParty.create({
            data: {
                name,
                acronym,
                representative,
                foundationDate: foundationDate ? new Date(foundationDate) : null,
                logoUrl: file ? `/uploads/${file.filename}` : null
            }
        });

        res.status(201).json(party);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

export const createCandidate = async (req: Request, res: Response) => {
    try {
        const { fullName, idHash, vicepresident, partyId } = req.body;
        const files = req.files as { [fieldname: string]: Express.Multer.File[] };
        
        const photoUrl = files['photo'] ? `/uploads/${files['photo'][0].filename}` : null;
        const planUrl = files['plan'] ? `/uploads/${files['plan'][0].filename}` : null;

        const candidate = await prisma.candidate.create({
            data: {
                fullName,
                idHash,
                vicepresident,
                partyId: parseInt(partyId),
                photoUrl,
                planUrl
            }
        });

        res.status(201).json(candidate);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

export const createElection = async (req: Request, res: Response) => {
    try {
        const { title, startTime, endTime } = req.body;

        const election = await prisma.election.create({
            data: {
                title,
                startTime: new Date(startTime),
                endTime: new Date(endTime)
            }
        });

        res.status(201).json(election);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

export const uploadVoterRoll = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const file = req.file;

        if (!file) {
            return res.status(400).json({ error: "No CSV file uploaded" });
        }

        const electionId = parseInt(id);
        const records: any[] = [];
        
        const parser = fs.createReadStream(file.path).pipe(parse({ columns: true }));
        for await (const record of parser) {
            records.push(record);
        }

        const newVoters = [];
        const leaves = [];

        // Fetch all existing voters for this election to avoid duplicates
        const existingVoters = await prisma.voter.findMany({ where: { electionId } });
        const existingMap = new Map(existingVoters.map(v => [v.idNumber, v.address]));

        for (const row of records) {
            if (row.idNumber) {
                if (existingMap.has(row.idNumber)) {
                    // Already exists, just add the existing address to the merkle tree
                    leaves.push([existingMap.get(row.idNumber)]);
                } else {
                    // New voter, generate wallet and PIN
                    const accessCode = Math.random().toString(36).substring(2, 8).toUpperCase();
                    const wallet = ethers.Wallet.createRandom();
                    
                    newVoters.push({
                        idNumber: row.idNumber,
                        fullName: row.fullName || null,
                        accessCode: accessCode,
                        address: wallet.address,
                        privateKey: wallet.privateKey,
                        province: row.province || "Pichincha",
                        electionId
                    });
                    leaves.push([wallet.address]);
                }
            }
        }

        if (leaves.length === 0) {
            if (req.file) fs.unlinkSync(req.file.path);
            return res.status(400).json({ error: "CSV file is empty or invalid" });
        }

        // Generate Merkle Tree
        const tree = StandardMerkleTree.of(leaves, ["address"]);
        const root = tree.root;

        // Save to Database
        if (newVoters.length > 0) {
            await prisma.voter.createMany({
                data: newVoters
            });
        }

        const election = await prisma.election.update({
            where: { id: electionId },
            data: { merkleRoot: root }
        });

        // Clean up CSV
        fs.unlinkSync(file.path);

        res.status(200).json({
            message: "Voter roll uploaded and Merkle tree generated",
            merkleRoot: root,
            totalVoters: leaves.length,
            newVotersCreated: newVoters.length,
            treeDump: tree.dump() 
        });

    } catch (error: any) {
        if (req.file) fs.unlinkSync(req.file.path);
        res.status(500).json({ error: error.message });
    }
};

export const bulkUpload = async (req: Request, res: Response) => {
    try {
        const file = req.file;
        if (!file) {
            return res.status(400).json({ error: "No JSON file uploaded" });
        }

        const data = JSON.parse(fs.readFileSync(file.path, 'utf8'));

        let results = {
            partiesCreated: 0,
            candidatesCreated: 0,
            electionsCreated: 0,
            votersCreated: 0,
            merkleRootsGenerated: 0
        };

        // 1. Process Parties
        const partyMap = new Map(); // name -> id
        if (data.parties && Array.isArray(data.parties)) {
            for (const p of data.parties) {
                let party = await prisma.politicalParty.findUnique({ where: { name: p.name } });
                if (!party) {
                    party = await prisma.politicalParty.create({
                        data: {
                            name: p.name,
                            acronym: p.acronym,
                            color: p.color || null,
                            representative: p.representative,
                            foundationDate: p.foundationDate ? new Date(p.foundationDate) : null,
                            logoUrl: p.logoUrl || null
                        } as any
                    });
                    results.partiesCreated++;
                }
                partyMap.set(party.name, party.id);
            }
        }

        // 2. Process Candidates
        if (data.candidates && Array.isArray(data.candidates)) {
            for (const c of data.candidates) {
                const partyId = partyMap.get(c.partyName);
                if (!partyId) {
                    console.warn(`Party ${c.partyName} not found for candidate ${c.fullName}`);
                    continue;
                }
                
                let candidate = await prisma.candidate.findUnique({ where: { idHash: c.idHash } });
                if (!candidate) {
                    candidate = await prisma.candidate.create({
                        data: {
                            fullName: c.fullName,
                            idHash: c.idHash,
                            vicepresident: c.vicepresident || null,
                            partyId: partyId,
                            photoUrl: c.photoUrl || null,
                            planUrl: c.planUrl || null,
                            workPlan: c.workPlan || null
                        } as any
                    });
                    results.candidatesCreated++;
                }
            }
        }

        // 3. Process Elections
        const electionMap = new Map(); // title -> id
        if (data.elections && Array.isArray(data.elections)) {
            for (const e of data.elections) {
                // Find first election by title (no unique constraint on title in schema)
                let election = await prisma.election.findFirst({ where: { title: e.title } });
                if (!election) {
                    election = await prisma.election.create({
                        data: {
                            title: e.title,
                            startTime: new Date(e.startTime),
                            endTime: new Date(e.endTime)
                        }
                    });
                    results.electionsCreated++;
                }
                electionMap.set(election.title, election.id);
            }
        }

        // Voters cannot be processed in JSON upload as per user request.

        // Clean up JSON
        fs.unlinkSync(file.path);

        res.status(200).json({
            message: "Bulk upload processed successfully",
            results
        });

    } catch (error: any) {
        if (req.file) fs.unlinkSync(req.file.path);
        res.status(500).json({ error: error.message });
    }
};

export const auditElection = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const election = await prisma.election.findUnique({
            where: { id: parseInt(id) },
            include: {
                voters: true
            }
        });

        if (!election) {
            return res.status(404).json({ error: "Election not found" });
        }

        if (!election.contractAddress) {
            // No blockchain deployed yet, just return DB stats as verified
            return res.status(200).json({
                electionTitle: election.title,
                contractAddress: null,
                dbStats: {
                    totalVoters: election.voters.length,
                    votesCast: election.voters.filter((v: any) => v.hasVoted).length,
                    // We'd need to calculate candidateVotes, but let's just do it properly below
                }
            });
        }

        // 1. Get DB Stats
        const dbTotalVoters = election.voters.length;
        const dbVotesCast = election.voters.filter((v: any) => v.hasVoted).length;

        // Fetch DB candidates to get their votes
        const candidates = await prisma.candidate.findMany({
            where: { provinceVotes: { some: { electionId: election.id } } },
            include: { party: true }
        });
        const dbCandidateVotes: Record<number, number> = {};
        candidates.forEach(c => {
            dbCandidateVotes[c.id] = c.votes;
        });

        // 2. Get Blockchain Stats
        const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || "http://127.0.0.1:8545");
        const votingAbi = [
            "event VoteCast(address indexed voter, uint256 candidateId)"
        ];
        const contract = new ethers.Contract(election.contractAddress, votingAbi, provider);
        
        // Fetch all VoteCast events from block 0 to latest
        const filter = contract.filters.VoteCast();
        const events = await contract.queryFilter(filter, 0, 'latest');
        
        const chainVotesCast = events.length;
        const chainCandidateVotes: Record<number, number> = {};
        
        events.forEach(event => {
            // event.args[1] is candidateId
            // @ts-ignore
            const cId = Number(event.args[1]);
            chainCandidateVotes[cId] = (chainCandidateVotes[cId] || 0) + 1;
        });

        // 3. Compare Integrity
        const integrityMatch = dbVotesCast === chainVotesCast;
        const discrepancies = [];

        for (const c of candidates) {
            const dbV = dbCandidateVotes[c.id] || 0;
            const chainV = chainCandidateVotes[c.id] || 0;
            if (dbV !== chainV) {
                discrepancies.push({
                    candidateId: c.id,
                    name: c.fullName,
                    dbVotes: dbV,
                    chainVotes: chainV
                });
            }
        }

        res.status(200).json({
            electionTitle: election.title,
            contractAddress: election.contractAddress,
            dbStats: {
                totalVoters: dbTotalVoters,
                votesCast: dbVotesCast,
                candidateVotes: dbCandidateVotes
            },
            chainStats: {
                votesCast: chainVotesCast,
                candidateVotes: chainCandidateVotes
            },
            integrity: {
                match: integrityMatch && discrepancies.length === 0,
                discrepancies
            }
        });

    } catch (error: any) {
        console.error("Audit Error:", error);
        res.status(500).json({ error: error.message });
    }
};
