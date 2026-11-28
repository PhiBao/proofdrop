# ProofDrop BNB edition: product review for the Agent ID Hackathon

Reviewed 2026-11-28 (UTC). Submission closes **2026-12-09 08:00 UTC**, about 11 days from now.
Scope: the product only (contract, API, web app, agent flow, live data). Submission copy is out of scope.

Sources: the [official announcement](https://www.binance.com/en/support/announcement/detail/95f5dbe0ea674a48a739b59e046648bf) (read through Binance's CMS API), the [Agentic Wallet skill](https://github.com/binance/binance-skills-hub/blob/main/skills/binance-web3/binance-agentic-wallet/SKILL.md), the repo at `9509de3`, the live API at `proofdrop-bnb-api.fly.dev`, and BNB Chain RPC reads.

> **Status update, 2026-11-28 13:00 UTC.** The findings below describe the pre-fix build at `9509de3` and are kept for context. The current build fixes B1–B4:
>
> - Agent ID gate is enforced on-chain in escrow v3 `0x33aa9a03…e775`: `balanceOf`, `handleOf`, duplicate-join rejection, and `maxEntries`.
> - Browser entry on BNB sends `joinAgent` on-chain.
> - The fake draws were removed; the API serves a clean database. Draw `#1` is a closed real test draw, and draw `#2` is the live 0.03999 BNB Agent Giveaway.
> - Escrow v3 is source-verified on BscScan: https://bscscan.com/address/0x33aa9a03a9a6a2a0d2ebe86c2455744a003ee775#code
> - The BNB proof page is published to DeWEB at https://1-1498.tapekit.org under `1.1498.tape`; it is no longer the X Layer copy.
> - A real agent join was verified: `kiter.ai`, tx.from the Agentic Wallet, value 0, `AgentJoined`, tx `0xdb9c4bbb…a08d96`.
>
> Still open: 30 distinct Agent ID interactions, the three-person funnel test, and the remaining review items below.

---

## 1. Verdict

The original blockers are fixed in the current build. The submission is now eligible on the hard rules:

- Escrow v3 `0x33aa9a03…e775` enforces the Agent ID gate on-chain and is source-verified on BscScan.
- Browser entry sends `joinAgent`; it is not an off-chain signature.
- The database is clean. Draw `#1` is a real closed test draw; draw `#2` is the live 0.03999 BNB Agent Giveaway.
- One real agent join is on-chain from the Agentic Wallet: `kiter.ai`, value 0, `AgentJoined`.
- The BNB proof page is a separate DeWEB artifact at https://1-1498.tapekit.org.

What still decides the result is distribution, not eligibility. The Innovation track wants **30 distinct Agent ID holders** interacting during the submission period. Draw `#2` is open until **Dec 8, 23:59 UTC**, leaving a day to settle before the **Dec 9, 08:00 UTC** deadline.

**Realistic odds:**
- **Agent Application Innovation Award (judged):** a fair shot at 6th to 10th place (800 USDC) and an outside shot at top 5 if the 30-address threshold is met.
- **Ecosystem Pioneer Award (on-chain ranking):** unlikely. It weights transaction volume and count, and a free-entry giveaway produces almost no volume. Treat any Pioneer placement as a bonus.

The findings below are the original pre-fix review and are kept as context for the fixes.

## 2. What the rules reward (paraphrased)

| Item | What it means for ProofDrop |
|---|---|
| Must be deployed on BNB Chain, **source verified and open-source on BscScan** | Hard eligibility rule. Escrow v3 `0x33aa…e775` is verified on BscScan; `deploy-bnb.sh` now verifies automatically when `BSCSCAN_API_KEY` is set. |
| Must "actively use Agent ID" | The current build checks `balanceOf` and `handleOf` in the contract, binds the name in `AgentJoined`, and indexes it into the public list. |
| Only activity **during the submission period** counts (from Nov 18) | Earlier X Layer history doesn't count. Redeploying a v2 contract now loses almost nothing. |
| Pioneer: ranked by Agent ID holder addresses interacting with **submitted contracts**, plus volume or tx count | Counts on-chain txs from Agent ID holders. Off-chain signatures and relayed txs (where the relayer is the sender) most likely don't count. |
| Innovation: needs a live product and **≥30 Agent ID addresses** interacting during the period | Same rule: the holder has to send the transaction to your contract. |
| Innovation scoring: Agent ID depth 30, practicality 25, completion 25, innovation 20 | Ties go to depth and completion. The TapeOut circuit counts as "innovation", but the judges come from Binance Wallet and BNB Chain, and their weighting favors Agent ID. |
| Red lines | Covered in section 7. Two need attention: "BNB" in domain names, and documenting privileged roles. |
| Abnormal behavior (volume manipulation, mass registration) = disqualification | Your giveaway is fine if real people join. Don't buy entries or fund farm wallets. |

The rules have one detail that helps you a lot: **each user can claim only one Agent ID, and it cannot be transferred.** That is close to one person, one ticket. Your own `docs/anti-bot.md` names sybil resistance as ProofDrop's biggest open weakness. Agent ID fixes that weakness, and that is the strongest story you have for this hackathon.

---

## 3. What I checked live

| Check | Result |
|---|---|
| Open draws on API | #1, #2, #3 all titled "Agent ID Open Draw", 0.002 BNB each, closing Dec 4. #6 untitled, closed today. #4 and #5 closed with 0 entries. |
| Entries | #1 and #2: alice/bob/carol (seeded). #3: alice/bob/carol plus kiter.ai. #6: kiter.ai (web signature, so not on-chain). |
| On-chain `AgentJoined` events since deploy | **1** (kiter.ai, draw 3) |
| `balanceOf` on the Agent ID registry for the "alice.ai" address | **0** |
| `balanceOf` for the orchestrator/deployer | 0, so `createDraw` txs don't count either |
| Cost of a real `joinAgent` | 31,415 gas at about 0.14 gwei, roughly **0.0000045 BNB**. Cheap, but not zero, and the guide says "No gas". |
| `/config` | Reports `"currency":"OKB"` on BNB Chain |
| Agent path (Binance AI → `baw contract-call`) | Proven to work once, end to end |

---

## 4. Findings, ranked

### Blockers

**B1. Web entries don't count toward any metric.**
`DrawPage.tsx` uses `signMessageAsync` and then `api.enter`, so nothing goes on-chain. Agent IDs also belong to the **Agentic Wallet**, which is a separate keyless wallet driven by `baw` and AI Pro. Most holders can't connect that wallet to a browser dApp, and the red lines ban QR or pairing-code login for it. In practice, the agent path is the only one that both works for holders and counts.
*Fix:* make the agent prompt the main entry path for Agent ID holders. On BNB, either remove the off-chain signature entry or turn it into an on-chain `joinAgent` call for browser wallets that do hold an Agent ID.

**B2. The Agent ID gate can be bypassed, and names can be spoofed.**
- `ProofDrop.sol::_recordAgentJoin` only checks the draw's state. It does not check `balanceOf(msg.sender)`, it does not prevent the same address joining twice, it ignores `maxEntries`, and it trusts the `agentId` string the caller passes in.
- `sync.rs::sync_agent_joins` inserts every event into the public list, with no registry check.

So any address can join, under any name. That breaks the one claim judges will test first.
*Fix (contract v2):* in `joinAgent`, require `IAgentID(registry).balanceOf(msg.sender) > 0`, read the name with `handleOf(msg.sender)` on-chain instead of taking it as input, keep a `joined[id][addr]` mapping, and enforce `maxEntries`. In the indexer, check the registry again as a second layer.

**B3. The open draws contain seeded entries with fake Agent IDs.**
alice, bob and carol appear in every open BNB draw, and their addresses hold no Agent ID. If the giveaway draw includes them and one of them wins, it looks like the operator kept the prize.
*Fix:* don't run the giveaway on draws #1 to #3. Start a clean draw on the v2 contract. Refund or close the old draws, or label them clearly as test draws. Never seed fake `.ai` names again.

**B4. BscScan verification is unconfirmed.**
This is a hard eligibility rule. Verify the current escrow and the v2 escrow, and put the "Contract Source Code Verified" link in the app footer.

### High

**H1. Agent ID is used only as an entry check.** That is the 30% criterion, and it is shallow. Section 6 lists ways to make it part of the core product.

**H2. The API still decides the list.** The committer key (the API) chooses which entries go into the Merkle root. With entries stored on-chain (B2 fix plus an entries array), `commitEntries` becomes unnecessary: the contract reads `entries[winnerIndex]` directly. No Merkle step, no committer, and anyone (or any agent) can run `draw`. That fixes the "committer liveness" risk from your README, and it is a much stronger answer to "why should I trust this?"

**H3. The funnel has a lot of steps, and some are invisible.** Before joining, a user needs: the Binance app, an Agentic Wallet, a claimed Agent ID, **Developer Mode** (which needs a risk signature, lasts 7 days, and requires the wallet balance to be under a cap), some BNB for gas in the *Agentic* wallet (often 0), and AI Pro or a local agent with `baw`. Each step loses people. Your guide covers Developer Mode but says "No gas", which is wrong.
*Fix:* say "about $0.003 of BNB in your Agentic Wallet" and show how to fund it (`baw wallet send` from the main wallet, or the in-app transfer). Test the funnel with 3 real people first and time each step.

**H4. Possible no-Developer-Mode entry path (investigate, don't assume).** `contract-call` and `sign-message` need Developer Mode. `wallet send` probably doesn't. If the v2 contract had a `receive()` that records an entry for an Agent ID holder and returns the dust in the same tx, entry would become "tell your agent: send 0.00001 BNB to <contract>". That removes the biggest drop-off step. Test with one wallet first: check whether `baw wallet send` allows a contract as recipient and whether the preview flags it. If you build it, return the full amount so it can't be read as a paid entry. Disclose it on the page, and don't present the returned dust as "volume".

### Medium

- **M1. Leftover X Layer copy on the BNB site.** `/config` says OKB. The connect modal says "Browser / OKX Wallet" and "Get OKX Wallet". The entry panel says "OKX Wallet or any browser wallet". The proof footer says "X LAYER". The demo page says "RECORDED ON X LAYER MAINNET". The demo banner text mentions X Layer, and formatting uses `okb()`. Judges will read this as a hasty port.
- **M2. The guide defaults to a closed draw.** `AgentGuide` uses `drawId = id ?? '5'`, and draw 5 is closed. The nav "Agent guide" link has no id, so it lands there. Point it to the current open draw from the API.
- **M3. Indexer cost grows every day.** Every 5 seconds the indexer rescans every log from block 136,180,000 to the latest block, in 5,000-block chunks, once per draw. Failed chunks are skipped silently. By Dec 9 that is hundreds of `eth_getLogs` calls per cycle on a public RPC. Joins will appear late or not at all, right when the giveaway is running. Save a cursor, scan once for all draws, and retry failed ranges.
- **M4. Messy draw list.** Three identical "Agent ID Open Draw" entries, one untitled draw, and two empty closed draws. Show one hero draw.
- **M5. Proof and winner pages don't show the `.ai` name prominently.** "Winner: alice.ai" is easier to share than an address.

### Polish

- Show a live counter on the draw page and landing page: "N Agent ID holders joined on-chain", linking to BscScan event logs. It gives visitors social proof, and it shows judges the 30-address threshold directly.
- Show the join tx hash next to each entry.
- Add a short prize terms block: free entry, no purchase, one per Agent ID, how the winner is notified, the claim window.

---

## 5. Scorecard (my estimate, Innovation rubric)

| Dimension (weight) | Now | After section 6 "Must" items | Why |
|---|---|---|---|
| Agent ID depth (30) | 10 | 21 | Now: off-chain check plus a label. After: on-chain gate, one person one ticket, name shown on winners, creator identity. |
| Practicality (25) | 15 | 19 | Giveaways are everywhere on Binance Square, and scam giveaways are a known problem there. Binance itself picks 20 community winners in this very hackathon. |
| Completion (25) | 12 | 20 | Now: no settled BNB draw with real Agent IDs, fake entries, X Layer leftovers. After: one or more real draws settled end to end before Dec 9. |
| Innovation (20) | 11 | 15 | The circuit is unusual, but "verifiable giveaway" isn't new. Agent IDs entering and auditing through their agents is new. |
| **Total** | **~48** | **~75** | A top-10 placement probably needs about 70 or more, but this is a guess since the field is unknown. |

---

## 6. How to strengthen the entry (prioritized)

### Must (days 1 to 3)

1. **Contract v2, gated by Agent ID on-chain.**
   - `joinAgent(id)`: require `balanceOf(msg.sender) > 0`, read `handleOf(msg.sender)`, record `entries[id].push(msg.sender)`, prevent double joins, enforce `maxEntries`, emit `AgentJoined(id, agent, handle)`.
   - Add an optional `requireAgentId` flag per draw so the product isn't tied to Agent ID only. On this deployment it stays on.
   - `draw(id)` reads the entries count on-chain, and `settle` pays `entries[winnerIndex]`. This removes the committer and the Merkle root for v2 draws. Keep the circuit call unchanged.
   - Drop `joinAgentWithSignature`, or keep it as a documented gasless option with a note that the holder isn't the tx sender, so it probably won't count in Binance's metric.
   - Foundry tests for: no Agent ID reverts, double join reverts, full draw reverts, spoofed name impossible. Add a fork test against the real registry `0x60B9…022F`.
   - Deploy, **verify on BscScan**, and document every privileged role (creator refund conditions, immutable treasury and fee, no owner, no pause, no mint).
2. **An entry flow that counts.** On BNB, the primary call to action is "Join with your agent" with a one-tap copy prompt. Browser wallet entry, if kept, sends `joinAgent` on-chain. Fix the gas wording and the guide's default draw.
3. **Clean data.** One fresh hero draw on v2, no seeded entries, old draws refunded or hidden.
4. **Remove the X Layer copy from the BNB build** (M1), and fix the indexer (M3).
5. **Funnel test with 3 people who aren't you.** Time each step and rewrite the guide around wherever they get stuck.

### Should (days 3 to 6): make Agent ID central to the product

6. **Creator identity and track record.** Require the creator to hold an Agent ID too. Because Agent IDs can't be transferred, a creator profile can't be bought or reset. Show "kiter.ai: 4 draws, 4 settled, 0 refunded, 31 unique entrants". It answers the question every Square user asks about a giveaway: "is this host legit?" This is new Agent ID value, not just an entry check.
7. **Agents as auditors.** Add a second prompt: "Verify ProofDrop draw N", where the agent reads the draw, re-runs the circuit `eval` with `baw` or a public RPC, and confirms the winner. "Ask your own agent whether the draw was fair" is a strong 15-second demo, and it fits the agent theme better than a proof page alone.
8. **Winner by name.** Proof page and share card read "Winner: name.ai", with a link to the settlement tx.
9. **Multi-winner draws (N winners).** The circuit already produces 36 bits per draw. Derive N indices without replacement. It also makes your giveaway more appealing (see section 8).

### Could (only if time remains)

10. **Stablecoin prizes (USDT or USDC on BSC).** "$20 in USDT" is clearer than 0.03 BNB, and the creator's escrow tx counts as volume.
11. **Agent ID eligibility rules set by the creator.** For example, an allowlist of `.ai` names, or "holders of token X". Keep it simple, and **never** add a "find a wallet by name" feature (that's a red line).
12. **Giveaway service for other teams.** Other hackathon teams also need giveaways. If they escrow on ProofDrop, their entrants interact with your contract, and you get a real third-party creator, which is your README's own next milestone. Offer it openly, without exchanging interactions.

### Deliberately skip

DeWEB on BNB, more circuit work, Very or Palm integration (Agent ID now covers that need), and the Postgres move. None of these move the score for this hackathon.

---

## 7. Red-line check

| Red line | Status | Action |
|---|---|---|
| No QR or pairing login for Agentic Wallet | OK | Keep the agent path inside AI Pro and `baw`. |
| Skills must not bypass confirmation | OK. The skill and prompt require preview and an explicit yes | Keep that wording. Don't add "auto-confirm" shortcuts to speed up the giveaway. |
| No unauthorized transfers or unlimited approvals | OK, `value = 0` and no approvals | If you build H4, refund the full amount in the same tx and disclose it. |
| Open source plus disclosed owner permissions | Partly. No owner exists, but the committer, refund and treasury roles aren't written up for BNB, and verification is unconfirmed | Add a "Permissions" section on the site and verify on BscScan. |
| No "Binance"/"BNB" in names or domains | **Reduced.** The old `proofdrop-bnb.pages.dev` project was deleted. The API host `proofdrop-bnb-api.fly.dev` and `/bnb/` path remain; they are descriptive, not impersonation. |
| No collecting secrets | OK | — |
| No promised returns | OK. Phrase the giveaway as a prize, never as "free money" or "earn" | — |
| Agent ID not used as a name→wallet lookup | Low risk. The entrant list shows name plus short address. `/agent-join?agentId=` builds calldata but doesn't return an address | Don't add search by name. Consider showing only the `.ai` name in the list. |

---

## 8. The $20 giveaway plan

The idea is right, because a giveaway is exactly what ProofDrop does. Run the campaign *on* ProofDrop and every entry also works as a product demo. To make it work:

- **Run it on the v2 contract, after the fixes.** Interactions with an unverified or spoofable contract are worth less, and fake entries in the draw are a disaster.
- **Aim for 60 entrants, not 30.** Some joins will fail, some wallets may not count, and Binance can exclude suspicious ones.
- **Split the prize.** One $20 winner out of 30 gives each entrant an expected value of about $0.67. That's weak given the Developer Mode friction. Options:
  - Run daily draws (for example, 5 draws of $4 from about Dec 1 to Dec 7). Each day produces a settled proof to post. Repeat joins raise tx count. "Daily" also shows recurring use.
  - Or one draw with 5 winners, if you build multi-winner (item 9).
- **Settle before the deadline.** Close the last draw by about Dec 8 00:00 UTC so the draw, settlement and any claim land inside the submission window. Judges should see a complete cycle with real `.ai` names.
- **Add a small extra for entrants who share a post.** For example, a separate $5 draw among entrants who post. Your entrants can also enter Binance's own community award (20 × 100 USDC) by posting about you with #BinanceWalletHackathon and #AgenticWallet. Say that in your call to action.
- **Channels:** Binance Square first (that's where Agent ID holders are). Post in English and Chinese, because a large share of Agentic Wallet users read Chinese. Then X with the hashtags, then BNB Telegram groups.
- **Post-ready assets:** a 30-second screen recording of the agent join, the copy-prompt link, and a live "N joined" counter.
- **Don't:** pay people per entry, fund wallets to create Agent IDs, use bots, or call the prize "free money". Stay inside "real people, one Agent ID each".
- **Budget:** add roughly $1 to $2 of BNB for the creator's gas and the 1% fee, which is negligible. If H4 isn't built, consider sending a few cents of BNB to entrants who report they have 0 BNB for gas, on request only. Note this could look like funded interactions, so keep it small and documented, or skip it.

---

## 9. Suggested timeline

| Date (UTC) | Work |
|---|---|
| Nov 28 to 29 | Contract v2 with tests and fork test. Deploy and verify on BscScan. Investigate H4. |
| Nov 30 | Entry flow, guide, copy cleanup, indexer fix, clean hero draw. Funnel test with 3 people. |
| Dec 1 | Launch the giveaway (draw 1). Square posts in EN and ZH. |
| Dec 1 to 5 | Daily draws and posts. Build creator track record, winner-by-name, verify prompt. |
| Dec 5 to 7 | Multi-winner or stablecoin prize if time allows. Final draw closes about Dec 7 to 8. |
| Dec 8 | Settle everything. Freeze the product. Capture evidence (unique Agent ID count with BscScan links). |
| Dec 9 08:00 | Deadline. |

---

## 10. Open questions to resolve first

1. Is escrow v3 `0x33aa…e775` verified on BscScan? **Yes.** https://bscscan.com/address/0x33aa9a03a9a6a2a0d2ebe86c2455744a003ee775#code
2. Does Binance count Agent ID interactions by `tx.from`, or would an event-bound relayed join also count? Assume `tx.from` unless the organizers say otherwise. You could ask in the official channel.
3. Is Binance AI Pro free for all users, or does it need a subscription or have a waitlist in some regions? If access is limited, the guide also needs a "local agent + `baw` CLI" path.
4. Can `baw wallet send` send to a contract address, and does it need Developer Mode? (This decides H4.)
5. How did kiter.ai's web entry on draw #6 connect? If the Binance app's in-app browser exposes the Agentic Wallet, an on-chain browser entry path may work for more users than I assumed in B1.
