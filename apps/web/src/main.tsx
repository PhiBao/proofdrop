import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WagmiProvider } from 'wagmi'
import { BrowserRouter, HashRouter } from 'react-router-dom'

import '@fontsource-variable/space-grotesk'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import '@fontsource/ibm-plex-mono/600.css'
import './styles.css'

import App from './App'
import { wagmiConfig } from './wagmi'

const Router = import.meta.env.VITE_HASH_ROUTER === '1' ? HashRouter : BrowserRouter
const basename = (import.meta.env.VITE_BASENAME as string | undefined) || undefined

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      refetchOnWindowFocus: false,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <Router basename={basename}>
          <App />
        </Router>
      </QueryClientProvider>
    </WagmiProvider>
  </StrictMode>,
)
