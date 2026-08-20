# Informe Técnico - Presentación Final de Proyecto Integrador

**Materia:** Blockchain
**Nivel:** Sexto Semestre

## 1. Ficha del Proyecto

| Campo | Dato |
| :--- | :--- |
| **Nombre del proyecto** | E-Voting Descentralizado con Meta-Transacciones para Ecuador |
| **Integrantes del equipo** | [Nombres de los integrantes] |
| **Problema que resuelve (1 línea)** | Falta de transparencia y riesgo de fraude en el conteo de votos del sistema electoral ecuatoriano. |
| **Red utilizada** | Ethereum Sepolia (Testnet) |
| **Dirección del contrato en Sepolia** | `0x7a031c3C98CDE4e6E26f4E4ECBaAc0456791838F` |
| **URL en Etherscan** | [https://sepolia.etherscan.io/address/0x7a031c3C98CDE4e6E26f4E4ECBaAc0456791838F](https://sepolia.etherscan.io/address/0x7a031c3C98CDE4e6E26f4E4ECBaAc0456791838F) |
| **Estándar de token usado** | N/A (Lógica nativa de votación, sin tokens transferibles) |
| **Gas del despliegue** | ~2,500,000 gas (Múltiples contratos: Factory, Candidates, etc.) |
| **Nº de transacciones ejecutadas** | [Insertar número, ej. 15] |
| **Costo estimado en mainnet (USD)** | Despliegue: ~$75.00 USD. Emisión de voto: ~$3.00 USD (a 15 gwei, ETH = $3000) |

---

## 2. Problema y Contexto

**¿Qué problema real resuelven?**
En el contexto ecuatoriano, los procesos electorales manejados por el Consejo Nacional Electoral (CNE) han sufrido históricamente de acusaciones de fraude, "apagones informáticos" (como en las presidenciales de 2017) e inconsistencias en las actas de escrutinio. La opacidad del sistema informático centralizado genera desconfianza ciudadana en los resultados democráticos.

**¿Quiénes son los usuarios afectados?**
1. Ciudadanos empadronados que dudan de que su voto sea contado correctamente.
2. Partidos políticos y candidatos que no tienen acceso de auditoría en tiempo real a las bases de datos.
3. Observadores internacionales (OEA, etc.) que dependen de la buena fe del administrador del sistema.

**¿Cómo se resuelve hoy sin blockchain y por qué falla?**
Actualmente se utiliza una arquitectura centralizada tradicional (bases de datos como PostgreSQL/Oracle controladas por el CNE). Falla porque existe un "punto único de fallo" (Single Point of Failure). Un administrador de base de datos malintencionado, o un atacante interno, puede alterar registros `UPDATE votos SET total = total + 1000 WHERE candidato_id = X` sin dejar un rastro público e inmutable. 

---

## 3. Justificación de Blockchain

**¿Por qué este problema NECESITA blockchain?**
El sistema electoral involucra a **múltiples partes que no confían entre sí** (partidos oficialistas vs. oposición). Nadie debería tener el poder absoluto sobre la base de datos. 
Si usáramos una base de datos PostgreSQL tradicional:
- El administrador raíz tiene acceso irrestricto.
- La auditoría es privada y requiere permisos especiales.
- No hay garantía criptográfica de que los registros del pasado no hayan sido alterados subrepticiamente.

Con blockchain (Smart Contracts) garantizamos:
1. **Inmutabilidad:** Un voto registrado (`VoteCast`) no puede ser borrado ni modificado por nadie, ni siquiera por el creador del contrato (Owner).
2. **Verificación sin intermediarios:** Cualquier ecuatoriano con conexión a internet puede conectar su nodo y verificar el balance de votos usando un explorador de bloques como Etherscan.
3. **Control de Acceso Descentralizado:** A través de un `MerkleTree`, garantizamos que solo el padrón electoral pueda votar, manteniendo su privacidad.

---

## 4. Arquitectura Técnica

### Diagrama de la Solución (Flujo de datos)
```mermaid
sequenceDiagram
    participant Elector (App/Web)
    participant Backend (Relayer)
    participant SmartContract (Sepolia)
    
    Elector->>Backend: Firma su voto con llave privada (Off-chain)
    Backend->>SmartContract: castVote(candidato, firma, merkleProof)
    SmartContract->>SmartContract: ECDSA.recover(firma) == elector
    SmartContract->>SmartContract: MerkleProof.verify(elector)
    SmartContract->>SmartContract: Registra voto (hasVoted = true)
    SmartContract-->>Backend: Emite Evento VoteCast
    Backend-->>Elector: Confirmación de Tx Hash
```

**Selección de Red**
Hemos desplegado el prototipo en **Ethereum Sepolia** (Testnet) por fines académicos. Sin embargo, para producción elegiríamos una Layer 2 como **Arbitrum o Polygon**. ¿El motivo? Costos y velocidad. En Ethereum Mainnet, un voto costaría $3, inviable para 13 millones de ecuatorianos; en Polygon, costaría fracciones de centavo.

**Diseño del Smart Contract**
Nuestra solución implementa múltiples contratos interactuando entre sí:
- `VotingContract.sol`: Maneja la lógica core de la elección.
  - **Mappings:** `mapping(address => bool) hasVoted` y `mapping(uint256 => uint256) voteCounts`.
  - **Structs:** Administrados desde el contrato de Registro (ej. `CandidateInfo` en `Candidate.sol`).
  - **Control de Acceso:** Uso exhaustivo de `modifier onlyActive()` y `Ownable` para gestión administrativa.
  - **Seguridad:** Implementación de Meta-Transacciones (`ECDSA.recover`) permitiendo que el servidor pague el gas de los usuarios ("Gasless voting").

**¿Qué va On-Chain y Off-Chain?**
- **On-chain:** Totales de votos, IDs de candidatos, la raíz criptográfica del padrón electoral (Merkle Root) y la validación de firmas. (Justificación: Máxima seguridad e inmutabilidad de los resultados).
- **Off-chain:** Identidad real de los votantes (Nombres, Cédula), fotos y planes de trabajo de candidatos. (Justificación: Cumplimiento de la Ley Orgánica de Protección de Datos Personales del Ecuador y abaratamiento de costos de almacenamiento).

---

## 5. Análisis Crítico

**Análisis de Costos (Mainnet vs Layer 2)**
Con gas medido en Sepolia, la función `castVote` consume aproximadamente `90,000` de gas.
- **En Ethereum Mainnet:** (90k gas * 15 gwei * $3000/ETH) = **$4.05 por voto.** Para 13 millones de electores, costaría ~$52 millones de dólares (inviable).
- **En Arbitrum/Polygon:** El mismo voto costaría aproximadamente **$0.002**. El costo total nacional sería $26,000 USD, mucho menor al presupuesto informático actual del CNE.

**Limitaciones**
- El uso de un servidor *Relayer* introduce cierta centralización para el pago de gas. Si el servidor cae, los usuarios no pueden votar gratis.
- La identidad: Actualmente dependemos del CNE (off-chain) para construir el Merkle Tree del padrón. Si el CNE incluye votantes falsos en el Merkle Root, la blockchain no puede saberlo ("Garbage in, garbage out").

**Riesgos**
1. **Pérdida de la Private Key del Owner:** Si el administrador pierde el acceso a la llave que crea las elecciones (`ElectionFactory`), se pierde el control administrativo. Solución mitigante: Usar una billetera MultiSig (Gnosis Safe).
2. **Bugs en el Smart Contract:** Un ataque de re-entrada u otro bug en `castVote` podría dañar el proceso. Solución: Auditar contratos profesionales.

**Marco Legal en Ecuador**
Actualmente, el *Código de la Democracia* exige que el CNE administre los escrutinios y no menciona tecnologías distribuidas. Implementar esto requeriría una reforma electoral que avale legalmente las firmas digitales criptográficas (como las de la blockchain) como válidas para emitir el sufragio, equiparándolas a las de entidades de certificación autorizadas en el país.

---

## 6. Conclusiones y Siguiente Paso

**¿Qué aprendimos?**
Aprendimos que la blockchain no es solo una base de datos, sino un árbitro neutral. Comprender cómo usar firmas ECDSA off-chain y validarlas on-chain fue el mayor desafío, pero nos permitió diseñar un sistema donde los votantes no necesitan tener criptomonedas para participar.

**Siguientes Pasos (A 6 meses)**
Con más tiempo y presupuesto, implementaríamos:
1. Pruebas de Conocimiento Cero (Zero-Knowledge Proofs - zk-SNARKs) para garantizar el total anonimato del voto; actualmente con ECDSA la dirección pública queda vinculada al candidato.
2. Despliegue en una red privada Hyperledger Besu o una L2 pública de bajo costo.

**¿Lo llevaríamos a producción?**
Sí, pero de manera gradual. No reemplazaríamos las elecciones nacionales de inmediato. Comenzaríamos vendiendo la plataforma a gremios, universidades (ej. federaciones de estudiantes) y elecciones barriales. Una vez probada su robustez social y técnica, se podría presentar como un proyecto piloto de "voto telemático auditable" al CNE para los ecuatorianos en el exterior.

---

## Referencias (Formato APA 7)

- Nakamoto, S. (2008). *Bitcoin: A Peer-to-Peer Electronic Cash System*. Decentralized Business Review. 
- OpenZeppelin. (2024). *OpenZeppelin Contracts Documentation*. https://docs.openzeppelin.com/contracts/
- Buterin, V. (2014). *A Next-Generation Smart Contract and Decentralized Application Platform*. Ethereum White Paper.
- Consejo Nacional Electoral del Ecuador (CNE). (2020). *Código de la Democracia*. Registro Oficial.
