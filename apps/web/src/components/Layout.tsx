import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAccount } from 'wagmi'

import { ConnectButton } from './ConnectButton'
import { NetworkSwitch } from './NetworkSwitch'
import { Logo } from './Logo'
import { activeChain } from '../wagmi'
import { CONTRACT_ADDRESS } from '../config'
import { useSwitchToActiveChain } from '../hooks/useActiveChain'

const nav = [
  { to: '/explore', label: 'Explore' },
  { to: '/create', label: 'Start a draw' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/demo', label: 'Demo' },
]

export function Layout() {
  const location = useLocation()
  const isProof = location.pathname.endsWith('/proof')
  const { isConnected, chainId } = useAccount()
  const { switchToActiveChain, switching, error: switchError } = useSwitchToActiveChain()
  const wrongChain = isConnected && chainId !== undefined && chainId !== activeChain.id

  return (
    <div className="shell">
      <header className="site-header">
        <LinkLogo />
        <nav className="site-nav" aria-label="Primary">
          {nav.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="header-right">
          <NetworkSwitch />
          <ConnectButton />
        </div>
      </header>
      <nav className="mobile-nav" aria-label="Mobile">
        {nav.map((item) => (
          <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'mobile-nav-link active' : 'mobile-nav-link')}>
            {item.label}
          </NavLink>
        ))}
      </nav>
      {wrongChain && (
        <div className="chain-banner">
          <span className="chain-banner-text">
            {switchError ?? `Your wallet is on another network. Draws run on ${activeChain.name}.`}
          </span>
          <button
            className="btn btn-solid btn-sm"
            type="button"
            onClick={() => void switchToActiveChain()}
            disabled={switching}
          >
            {switching ? 'Switching…' : `Switch to ${activeChain.name}`}
          </button>
        </div>
      )}
      <main className={isProof ? 'main proof-main' : 'main'}>
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="footer-brand">
          <Logo />
          <p className="footer-line">Prize escrow and verifiable draws on {activeChain.name}.</p>
        </div>
        <div className="footer-cols">
          <div>
            <span className="mono-label">PROTOCOL</span>
            <a href={activeChain.blockExplorers.default.url} target="_blank" rel="noreferrer">{activeChain.name} ↗</a>
            <a href="https://tapeout.net" target="_blank" rel="noreferrer">TapeOut ↗</a>
            <a href="https://fabx.tech" target="_blank" rel="noreferrer">FabX ↗</a>
          </div>
          <div>
            <span className="mono-label">PROOF</span>
            <a href="https://1-2-413.tapekit.org" target="_blank" rel="noreferrer">DeWEB proof ↗</a>
            <Link to="/demo">Demo</Link>
            {activeChain.id === 56 && <Link to="/agent-guide">Agent guide</Link>}
            <a href={`${activeChain.blockExplorers.default.url}/address/${CONTRACT_ADDRESS}`} target="_blank" rel="noreferrer">Escrow contract ↗</a>
            <a href="https://github.com/PhiBao/proofdrop" target="_blank" rel="noreferrer">Source ↗</a>
            <a href={activeChain.id === 56 ? 'https://proofdrop.uconfidant.tech' : 'https://proofdrop-bnb.pages.dev'}>
              {activeChain.id === 56 ? 'X Layer app ↗' : 'BNB Chain app ↗'}
            </a>
          </div>
          <div>
            <span className="mono-label">CONNECT</span>
            <a href="https://x.com/xProofDrop" target="_blank" rel="noreferrer">X · @xProofDrop ↗</a>
          </div>
        </div>
        <p className="footer-fine mono">
          NO CUSTODIAN · NO ORACLE · CIRCUIT-DECIDED · {activeChain.name.toUpperCase()} {activeChain.id}
        </p>
      </footer>
    </div>
  )
}

function LinkLogo() {
  return (
    <NavLink to="/" className="logo-link" aria-label="ProofDrop home">
      <Logo />
    </NavLink>
  )
}
