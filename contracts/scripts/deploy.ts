import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);

  // 1. Deploy PoliticalParty
  const PoliticalParty = await ethers.getContractFactory("PoliticalParty");
  const politicalParty = await PoliticalParty.deploy();
  await politicalParty.waitForDeployment();
  const partyAddress = await politicalParty.getAddress();
  console.log("PoliticalParty deployed to:", partyAddress);

  // 2. Deploy Candidate (Registry)
  const Candidate = await ethers.getContractFactory("Candidate");
  const candidateRegistry = await Candidate.deploy(partyAddress);
  await candidateRegistry.waitForDeployment();
  const candidateAddress = await candidateRegistry.getAddress();
  console.log("Candidate Registry deployed to:", candidateAddress);

  // 3. Deploy ElectionFactory
  const ElectionFactory = await ethers.getContractFactory("ElectionFactory");
  const electionFactory = await ElectionFactory.deploy(candidateAddress);
  await electionFactory.waitForDeployment();
  const factoryAddress = await electionFactory.getAddress();
  console.log("ElectionFactory deployed to:", factoryAddress);

  // 4. Deploy ResultsAnchor
  const ResultsAnchor = await ethers.getContractFactory("ResultsAnchor");
  const resultsAnchor = await ResultsAnchor.deploy();
  await resultsAnchor.waitForDeployment();
  const resultsAnchorAddress = await resultsAnchor.getAddress();
  console.log("ResultsAnchor deployed to:", resultsAnchorAddress);

  console.log("\n--- COPY THESE VALUES TO BACKEND .env ---");
  console.log(`ELECTION_FACTORY_ADDRESS="${factoryAddress}"`);
  console.log(`RELAYER_PRIVATE_KEY="<Private key of account 0 or 1 from hardhat node>"`);
  console.log(`RPC_URL="http://127.0.0.1:8545"`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
