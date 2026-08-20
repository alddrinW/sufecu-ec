import { ethers } from "ethers";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config();

const prisma = new PrismaClient();

const factoryAbi = [
  "function createElection(string _title, bytes32 _merkleRoot, uint256 _startTime, uint256 _endTime) external",
  "event ElectionCreated(uint256 indexed id, address contractAddress, string title)"
];

async function main() {
  console.log("Iniciando creación de la elección en la Blockchain...");
  
  // 1. Obtener la elección actual
  const election = await prisma.election.findFirst({
      orderBy: { id: 'desc' }
  });
  
  if (!election) throw new Error("No hay elecciones en la BD.");
  if (!election.merkleRoot) throw new Error("La elección no tiene Merkle Root (sube el CSV de votantes primero en el frontend).");
  if (election.contractAddress) {
      console.log("✅ Esta elección ya tiene un contrato:", election.contractAddress);
      console.log("No necesitas hacer nada más. ¡Ve a votar!");
      return;
  }

  // 2. Configurar ethers (Se añaden || "" para evitar error de TypeScript string | undefined)
  const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || "");
  const wallet = new ethers.Wallet(process.env.RELAYER_PRIVATE_KEY || "", provider);
  const factoryAddress = process.env.ELECTION_FACTORY_ADDRESS;
  
  if (!factoryAddress) throw new Error("Falta ELECTION_FACTORY_ADDRESS en el .env");

  const factory = new ethers.Contract(factoryAddress, factoryAbi, wallet);

  console.log(`Enviando transacción al Factory (${factoryAddress})...`);
  
  // 3. Llamar a createElection en el contrato Factory
  const startTime = Math.floor(Date.now() / 1000) + 10;
  const endTime = startTime + (30 * 24 * 60 * 60);
  
  const tx = await factory.createElection(
    election.title,
    election.merkleRoot,
    startTime,
    endTime
  );
  
  console.log("⏳ Transacción enviada! Hash:", tx.hash);
  console.log("Esperando que la red confirme el bloque (esto puede tardar unos segundos)...");
  
  const receipt = await tx.wait();
  
  // 4. Leer el evento para obtener la nueva dirección del contrato
  let contractAddress = null;
  if (receipt && receipt.logs) {
      for (const log of receipt.logs) {
          try {
              const parsed = factory.interface.parseLog({ topics: [...log.topics], data: log.data });
              if (parsed && parsed.name === "ElectionCreated") {
                  contractAddress = parsed.args.contractAddress;
                  break;
              }
          } catch (e) { }
      }
  }
  
  if (!contractAddress) throw new Error("No se pudo obtener el contractAddress del evento.");
  
  console.log("🎉 ¡Contrato de Votación creado exitosamente!");
  console.log("📍 Dirección del nuevo contrato:", contractAddress);
  
  // 5. Guardar en la base de datos
  await prisma.election.update({
      where: { id: election.id },
      data: { contractAddress }
  });
  
  console.log("💾 Base de datos actualizada correctamente con el Contract Address.");
  console.log("🚀 ¡TODO LISTO! Ya puedes ir al frontend y votar, ahora sí se enviará a la blockchain.");
}

main().catch(console.error);
