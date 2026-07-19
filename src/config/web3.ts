import { createWeb3Modal, defaultWagmiConfig } from '@web3modal/wagmi/react'
import { QueryClient } from '@tanstack/react-query'
import { polygon, sepolia } from 'wagmi/chains'
import type { Chain } from 'viem'

export const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID

if (!projectId) {
  throw new Error(
    'Missing VITE_WALLETCONNECT_PROJECT_ID. Copy .env.example to .env and set a WalletConnect Cloud project id.',
  )
}

// Sepolia is used during development, Polygon Mainnet is the production target.
export const chains = [sepolia, polygon] as const satisfies readonly [Chain, ...Chain[]]

const metadata = {
  name: 'Crypto Wallet',
  description: 'Stablecoin wallet for USDC, USDT and DAI',
  url: window.location.origin,
  icons: [`${window.location.origin}/favicon.svg`],
}

export const wagmiConfig = defaultWagmiConfig({
  chains,
  projectId,
  metadata,
})

createWeb3Modal({
  wagmiConfig,
  projectId,
  enableAnalytics: false,
})

export const queryClient = new QueryClient()

export function isSupportedChainId(chainId: number): boolean {
  return chains.some((chain) => chain.id === chainId)
}
