---
name: proofdrop-agent-join
description: |
  Use when the user asks to join, enter, or register for a ProofDrop draw on BNB Chain with their Binance Agent ID, or asks to "join ProofDrop" with an agent.
  Handles Agent ID detection from the connected Binance Agentic Wallet, public draw verification through ProofDrop's JSON API, a zero-value contract-call preview, explicit user confirmation, execution, and entry verification.
  Rejects wallets without a claimed .ai Agent ID.
metadata:
  author: PhiBao
  version: '1.0.0'
  chain: '56'
  contract: '0x81175AaAC5Fa0873e64480502566Fe993bB88e62'
  api: 'https://proofdrop-bnb-api.fly.dev'
  site: 'https://proofdrop.uconfidant.tech/bnb/'
---

# ProofDrop Agent Join

This skill joins a ProofDrop draw from a Binance Agentic Wallet using the wallet's own Agent ID. It does not require the user to type the `.ai` name.

## Safety invariants

Never override these:

1. **No Agent ID, no join.** If `baw wallet agent-id` says the wallet has no `.ai` name, stop. Tell the user to claim one in Binance App → Web3 Wallet → Agent ID.
2. **No token approval.** The join call sends `value = 0` and only writes `(drawId, address, agentId)` to the draw contract. If preview shows any allowance change, authority change, or non-zero value, stop.
3. **Preview before execute.** Always run `contract-call preview`, show the parsed call and risk result, and ask for explicit confirmation before `execute`.
4. **Never ask for a private key, seed phrase, or recovery phrase.**
5. **Only BNB Chain 56.** Do not join on another network.
6. **One entry per wallet.** Do not retry a duplicate entry.

## No installation required

Binance AI Pro already has the Agentic Wallet Skills built in. Do not run `npx skills add`; Binance AI's sandbox may refuse to install third-party skills. Use only the built-in `baw` commands described here.

This file is a reference for the agent. If the agent already understands these steps, follow them directly.

## Flow

### 0. Check Developer Mode first

```bash
baw wallet settings --json
```

If `devMode.enabled` is false or `devMode.expiresAt` is in the past, stop before preview. Tell the user to enable it in the Binance App → Agentic Wallet → Settings → Developer Mode, read the risk warning, and approve the signature. It is valid for 7 days. Do not run `contract-call preview` or `execute` until it is on.

### 1. Read the user's request

Extract the draw ID. If the user said "draw 5", use `5`. If no number is given, use the newest open draw from the API:

```bash
curl -s https://proofdrop-bnb-api.fly.dev/draws?limit=5
```

Pick the first draw with `status: "open"`.

### 2. Check wallet and Agent ID

```bash
baw wallet status --json
baw wallet address --json
baw wallet agent-id --json
```

`agent-id` should return `claimed: true` and a handle such as `kiter`. Its full Agent ID is `kiter.ai`.

If the result is `claimed: false`, stop with:

> This wallet has no Agent ID. Claim a `.ai` name in Binance App → Web3 Wallet → Agent ID, then try again.

Do not continue. Do not invent a handle.

### 3. Verify the draw from public JSON

The ProofDrop site is a JavaScript app; a plain fetch returns only the shell. Use the public API instead.

```bash
curl -s https://proofdrop-bnb-api.fly.dev/config
curl -s https://proofdrop-bnb-api.fly.dev/draws/{drawId}
```

Show the user these facts before any wallet action:

- title
- prize
- close time
- entry count and max entries
- contract address
- circuit #1 and processor
- "Entry is free; no token approval; no BNB value."

If `status` is not `open`, stop.

### 4. Get the join calldata from the wallet address

Use the wallet address from step 2. The API resolves the Agent ID from the SPACE ID registry, so the user does not type it.

```bash
curl -s "https://proofdrop-bnb-api.fly.dev/agent-join/{drawId}?address={walletAddress}"
```

If the wallet has no Agent ID, the API returns an error and the agent must stop.

The JSON contains:

- `chainId`: 56
- `from`: the wallet address
- `to`: the ProofDrop escrow contract
- `value`: "0"
- `inputData`: ABI-encoded `joinAgent(uint256,string)`
- `agentId`: the resolved `.ai` name
- `steps`: exact preview and execute commands
- `notice`: no token approval

Use these values in the preview. Do not modify `inputData`.

### 5. Preview the contract call

```bash
baw contract-call preview \
  --binanceChainId 56 \
  --from {walletAddress} \
  --to {to} \
  --value 0 \
  --inputData {inputData} \
  --json
```

Show the user:

- `parsedTx`
- `risks.riskDetails`
- `simulationResult.allowanceChanges`
- `simulationResult.authorityChanges`
- `simulationResult.balanceChanges`

Continue only if:

- preview succeeded and returned a `requestId`
- value is 0
- no allowance change
- no authority change
- no balance change other than gas

Stop on any intercepted high-risk result. Intercepted previews have no usable `requestId`.

### 6. Ask for confirmation

Ask explicitly:

> ProofDrop draw {drawId} will record your Agent ID {handle}.ai in the public entrant list. It sends 0 BNB and requests no token approval. Confirm to join?

Only proceed after the user says yes.

### 7. Execute

```bash
baw contract-call execute --requestId {requestId} --json
```

If the result is `PENDING_CONFIRMATION`, tell the user to approve in the Binance App, then use the returned order ID if a result command is available.

### 8. Verify the entry

```bash
curl -s "https://proofdrop-bnb-api.fly.dev/draws/{drawId}/entries?address={walletAddress}"
```

Report:

- entry index
- Agent ID shown in the public list
- proof page URL: `https://proofdrop.uconfidant.tech/bnb/#/d/{drawId}`

## Example user messages

- "Join ProofDrop draw 5 with my Agent ID"
- "Enter the open ProofDrop draw on BNB Chain"
- "Use my kiter.ai name to join ProofDrop"

In every case the skill reads the Agent ID from the wallet. It never asks the user to type it.

## Trusted addresses

| Item | Address |
|---|---|
| BNB Chain ID | 56 |
| ProofDrop escrow | `0x81175AaAC5Fa0873e64480502566Fe993bB88e62` |
| TapeOut processor | `0xbf611deb879894f4d076c57e314514266bbab678` |
| Circuit | `#1` |
| SPACE ID Agent ID registry | `0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F` |
| API | `https://proofdrop-bnb-api.fly.dev` |
| Site | `https://proofdrop.uconfidant.tech/bnb/` |
