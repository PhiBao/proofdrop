# BNB Chain edition

Built for the Binance Wallet × BNB Chain Agent ID Hackathon.

## On-chain objects

| Item | Value |
|---|---|
| TapeOut processor | `0xbf611deb879894f4d076c57e314514266bbab678` |
| Circuit | `#1` |
| Circuit info | 17 inputs, 9 outputs, 0 state, 403 NAND |
| Escrow v3 | `0x33aa9a03a9a6a2a0d2ebe86c2455744a003ee775` |
| Verified interaction | Agent `kiter.ai` joined draw #1; tx.from is the Agentic Wallet, value 0, event `AgentJoined`; tx `0xdb9c4bbb…a08d96` |
| BscScan verification | Submitted, awaiting BscScan queue confirmation |
| Old escrow | `0x81175AaAC5Fa0873e64480502566Fe993bB88e62` (test draws only) |
| DeWEB container | `0x3354beDA96458b6DBF0117c9f558Cc29D476f9BA` |
| Factory | `0x68224F668083c29e9800Be2a646d42d18cedF7e2` |

Processor and circuit verified: netlist byte-identical to `circuit/draw_mix.hex`.

## Hosting

| Surface | URL |
|---|---|
| Web | https://proofdrop.uconfidant.tech/bnb/ |
| Separate deployment (fallback) | https://proofdrop-bnb.pages.dev |
| API | https://proofdrop-bnb-api.fly.dev |
| API RPC | Chainstack BSC mainnet, stored as a Fly secret; never exposed to the browser |
| Explorer | https://bscscan.com |
| Network switch in header | dropdown at the badge position |
| Current draw | `#2` “ProofDrop Agent Giveaway”, 0.03999 BNB, open until Dec 8 23:59 UTC |
| Current draw URL | https://proofdrop.uconfidant.tech/bnb/#/d/2 |
| Test draw | `#1` “ProofDrop v3 Test Draw”, 0.0001 BNB, closed |
| Agent guide | `/bnb/#/agent-guide` |
| Agent skill | `skills/proofdrop-agent-join/SKILL.md` (reference only; Binance AI Pro uses built-in tools) |
| Address-based join API | `GET /agent-join/{id}?address=0x…` |
| On-chain join sync | `AgentJoined` events indexed into the public entrant list with a block cursor |
| Join calldata API | `GET /agent-join/{id}?agentId=kiter.ai` |
| Auto-switch | Dropdown switch navigates to the other edition; wallet switches to chain 56 or 196 automatically |

## Agent ID integration

- Entry form detects the `.ai` name from the connected wallet and shows it as a read-only verified chip. The contract itself requires `balanceOf(agent) > 0`, reads `handleOf(agent)`, rejects a spoofed string, rejects duplicate joins, and enforces `maxEntries`. The indexer separately imports the `AgentJoined` events.
- API stores the Agent ID with the signed entry and shows it in the public entrant list.
- Contract exposes two on-chain join paths:
  - `joinAgent(id, agentId)` — direct transaction, agent pays gas.
  - `joinAgentWithSignature(id, agent, agentId, signature)` — gasless relayed transaction; relayer pays gas and the contract binds the agent address.
- Both emit `AgentJoined(id, agent, agentId)` for public verification.
- Binance AI must have Developer Mode enabled before preview. The guide tells the agent to check `baw wallet settings --json` first and stop if it is off.
- Entry is free; only BNB network gas applies. The browser path sends a zero-value `joinAgent`; the agent path also sends a zero-value call.
- The Binance AI path uses built-in `baw` tools only. The browser entry path on BNB sends `joinAgent` on-chain, so it counts as a real contract interaction. It reads the wallet address, fetches address-based calldata (the API resolves the Agent ID on-chain), previews a zero-value `joinAgent` call, asks for confirmation, then executes. No skill install or typed Agent ID is required. A wallet without an Agent ID is rejected.

The Merkle leaf remains `keccak256(abi.encodePacked(uint32(index), address))` so the existing settlement proof stays valid. The Agent ID is identity metadata bound by the on-chain event.

## Funding

Opening the DeWEB container costs `0.012 BNB`. The BNB DomainBinding monthly fee is `0`, so name binding is free apart from gas. Circuit tape-out costs `0.0002 BNB` plus 403 transistor tokens.

A $20-scale prize needs about `0.036 BNB` at current prices. Check the deployer balance before creating the open draw.

## Deploy

```bash
./scripts/deploy-bnb.sh
cd apps/api && flyctl deploy --config fly-bnb.toml
```

Build the web with:

```bash
VITE_API_URL=https://proofdrop-bnb-api.fly.dev \
VITE_CHAIN_ID=56 \
VITE_CONTRACT_ADDRESS=0x81175AaAC5Fa0873e64480502566Fe993bB88e62 \
VITE_RPC_URL=https://bsc-dataseed.binance.org \
VITE_EXPLORER_URL=https://bscscan.com \
pnpm --dir apps/web build
```
