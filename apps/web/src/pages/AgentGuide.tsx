import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { activeChain } from '../wagmi'

export function AgentGuide() {
  const { id } = useParams()
  const [copied, setCopied] = useState(false)
  const drawId = id ?? '5'
  const url = `https://proofdrop.uconfidant.tech/bnb/#/d/${drawId}`
  const message = `Join ProofDrop draw ${drawId} on BNB Chain with my Agent ID\n${url}`

  async function copy() {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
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
            entry is accepted. No gas, no ticket price.
          </p>
        </div>
      </div>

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
        <div className="guide-command"><code>https://proofdrop-bnb-api.fly.dev/agent-join/{drawId}?address=YOUR_WALLET_ADDRESS</code></div>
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
        <span className="mono-label">3 · SEND THIS MESSAGE</span>
        <p>Paste this into Binance AI Pro. Do not type your Agent ID: the skill reads it from the connected wallet and rejects a wallet without one.</p>
        <div className="guide-command">
          <code>{message}</code>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void copy()}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <p className="guide-note mono">
          The agent signs one message. ProofDrop records your address and your verified Agent ID.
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
          The app detects your Agent ID automatically when your wallet is connected on BNB
          Chain. If it says “No Agent ID on this wallet”, claim one in Binance AI Pro first.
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
