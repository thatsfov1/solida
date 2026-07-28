import { createWeb3Modal, defaultWagmiConfig } from '@web3modal/wagmi/react'
import { QueryClient } from '@tanstack/react-query'
import { sepolia } from 'wagmi/chains'
import type { Chain } from 'viem'

export const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID

if (!projectId) {
  throw new Error(
    'Missing VITE_WALLETCONNECT_PROJECT_ID. Copy .env.example to .env and set a WalletConnect Cloud project id.',
  )
}

// Solida is intentionally scoped to the Sepolia thesis demo. Enabling a network
// without configured assets and protocol addresses would make it look supported
// while every feature remains unavailable.
export const chains = [sepolia] as const satisfies readonly [Chain, ...Chain[]]

const metadata = {
  name: 'Solida',
  description: 'Stablecoin wallet demo for USDC, USDT and DAI on Sepolia',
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
