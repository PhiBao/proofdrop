import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { activeChain } from '../wagmi'

const networks = [
  { id: 196, label: 'X Layer', path: '/' },
  { id: 56, label: 'BNB Chain', path: '/bnb' },
]

export function NetworkSwitch() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const location = useLocation()
  const path = `${location.pathname}${location.search}${location.hash}`

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  return (
    <div className="network-switch" ref={ref}>
      <button
        type="button"
        className="network-badge mono"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Switch network"
      >
        <span className="dot dot-good" />
        {activeChain.name.toUpperCase()}
        <span className="network-chevron">▾</span>
      </button>
      {open && (
        <div className="network-menu">
          <div className="wallet-menu-head">
            <span className="mono-label">NETWORK</span>
            <span className="mono">{activeChain.id}</span>
          </div>
          <p className="network-hint mono">Wallet switches automatically on open.</p>
          {networks.map((network) => (
            <a
              key={network.id}
              className="menu-item"
              href={network.path}
              onClick={() => setOpen(false)}
            >
              <span className={network.id === activeChain.id ? 'dot dot-good' : 'dot dot-muted'} />
              {network.label}
              {network.id === activeChain.id ? ' · active' : ' ↗'}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
