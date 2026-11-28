import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'

import { api } from '../api'
import { activeChain } from '../wagmi'

export function AgentGuide() {
  const { id } = useParams()
  const drawsQuery = useQuery({ queryKey: ['draws'], queryFn: () => api.getDraws(20) })
  const openDrawId = drawsQuery.data?.draws.find((draw) => draw.status === 'open')?.id
  const [copied, setCopied] = useState(false)
  const [copiedPrompt, setCopiedPrompt] = useState(false)
  const drawId = id ?? String(openDrawId ?? 1)
  const url = `https://proofdrop.uconfidant.tech/bnb/#/d/${drawId}`
  const apiJoin = `https://proofdrop-bnb-api.fly.dev/agent-join/${drawId}?address=YOUR_WALLET_ADDRESS`
  const message = `Join ProofDrop draw ${drawId} on BNB Chain with my Agent ID\n${url}`
  const fullPrompt = [
    `Join ProofDrop draw ${drawId} on BNB Chain with my Binance Agentic Wallet.`,
    'Do not install any skill or run npx. Use only your built-in Agentic Wallet tools.',
    '0. Run `baw wallet settings --json`. If devMode.enabled is false or expired, stop and tell me to enable Developer Mode in Binance App → Agentic Wallet → Settings. Do not preview or execute until it is on.',
    '1. Run `baw wallet status --json` and `baw wallet address --json`.',
    '2. Run `baw wallet agent-id --json`. If no .ai name is claimed, stop and tell me to claim one in Binance App → Web3 Wallet → Agent ID.',
    `3. Fetch ${apiJoin} using the address from step 1. The API resolves my Agent ID on BNB Chain and returns the contract calldata.`,
    '4. Run `baw contract-call preview --binanceChainId 56 --from MY_ADDRESS --to TO --value 0 --inputData INPUT_DATA --json` with the returned values. Show me the parsed call, risks, allowance changes, and authority changes.',
    '5. Ask me to confirm before executing. Only after I say yes, run `baw contract-call execute --requestId REQUEST_ID --json`.',
    `6. Verify with https://proofdrop-bnb-api.fly.dev/draws/${drawId}/entries?address=MY_ADDRESS and report my entry index and Agent ID.`,
    'No token approval. No BNB value. No skill install. Do not sign or execute before I confirm.',
  ].join('\n')

  async function copy() {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(fullPrompt)
      setCopiedPrompt(true)
      setTimeout(() => setCopiedPrompt(false), 1800)
    } catch {
      setCopiedPrompt(false)
    }
  }

  return (
    <div className="page guide-page">
      <div className="page-head">
        <div>
          <span className="eyebrow mono">AGENT ID GUIDE · BNB CHAIN</span>
          <h1>Join with your Agent ID.</h1>
          <p className="page-sub">
            One free entry per wallet. Your `.ai` name is verified on BNB Chain before the
            entry is accepted. Entry is free; only BNB network gas applies on the agent path.
          </p>
        </div>
      </div>

      <section className="guide-panel">
        <span className="mono-label">0 · ENABLE DEVELOPER MODE FIRST</span>
        <p>
          Contract preview and execution are blocked until Developer Mode is on. In the Binance
          app: <strong>Wallet → Agentic Wallet → Settings → Developer Mode</strong>. Read the
          risk warning and approve the signature the app shows. It stays on for 7 days and the
          wallet balance must be under the Developer Mode cap.
        </p>
        <p>
          Then tell the agent: <strong>“Developer mode is enabled, continue.”</strong> If the
          agent says preview is blocked, repeat this step before anything else.
        </p>
      </section>

      <section className="guide-panel">
        <span className="mono-label">1 · OPEN BINANCE AI PRO</span>
        <p>
          In the Binance app, go to <strong>Wallet → Agentic Wallet → Use Binance AI Pro</strong>.
          The Agentic Wallet Skills and the <code>baw</code> CLI are already built in.
        </p>
        <a
          className="text-link"
          href="https://web3.binance.com/en/dev-docs/products/agentic-wallet/ai-pro"
          target="_blank"
          rel="noreferrer"
        >
          Binance AI Pro docs ↗
        </a>
      </section>

      <section className="guide-panel">
        <span className="mono-label">1B · NO SKILL INSTALL NEEDED</span>
        <p>
          Binance AI Pro already has the Agentic Wallet tools built in. Do not run <code>npx</code>.
          Tell the agent to use <code>baw wallet address</code>, then fetch the join calldata from
          the public API using that address. The API reads your Agent ID from BNB Chain, so you
          never type it.
        </p>
        <div className="guide-command"><code>{apiJoin}</code></div>
      </section>

      <section className="guide-panel">
        <span className="mono-label">2 · CLAIM A `.ai` NAME</span>
        <p>
          If your wallet has no Agent ID yet, claim one in{' '}
          <strong>Binance App → Web3 Wallet → Agent ID</strong>. It is one non-transferable
          name per user. ProofDrop reads it from the SPACE ID registry on BNB Chain.
        </p>
        <a
          className="text-link"
          href="https://web3.binance.com/en/dev-docs/products/agentic-wallet/install"
          target="_blank"
          rel="noreferrer"
        >
          Agentic Wallet setup ↗
        </a>
      </section>

      <section className="guide-panel">
        <span className="mono-label">3 · COPY THIS FULL PROMPT</span>
        <p>
          Paste this into Binance AI Pro. Do not type your Agent ID. The agent reads it from the
          connected wallet and stops if the wallet has none.
        </p>
        <div className="guide-command">
          <code>{fullPrompt}</code>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void copyPrompt()}>
            {copiedPrompt ? 'Copied' : 'Copy prompt'}
          </button>
        </div>
        <p className="guide-note mono">
          Short version: {message.split('\n')[0]} — but the full prompt above is safer because it forces preview and confirmation.
        </p>
      </section>

      <section className="guide-panel">
        <span className="mono-label">4 · CHECK YOUR ENTRY</span>
        <p>
          Come back to the draw page. Your `.ai` name appears in the entrant list with status
          IN. If the wallet does not hold that name, the entry is rejected before it reaches
          the public list.
        </p>
        <Link className="btn btn-solid" to={`/d/${drawId}`}>Open draw #{drawId} →</Link>
      </section>

      <section className="guide-panel guide-help">
        <span className="mono-label">TROUBLESHOOTING</span>
        <p>
          If preview fails with a developer-mode error, enable Developer Mode in the Binance app
          before continuing. The app detects your Agent ID automatically when your wallet is
          connected on BNB Chain. If it says “No Agent ID on this wallet”, claim one in Binance AI Pro first.
          If it says “belongs to another wallet”, use the name shown in the green detection
          message.
        </p>
        <p className="mono">
          Current network: {activeChain.name} ({activeChain.id})
        </p>
      </section>
    </div>
  )
}
