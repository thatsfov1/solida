import { createWeb3Modal, defaultWagmiConfig } from '@web3modal/wagmi/react'
import { QueryClient } from '@tanstack/react-query'
import { http } from 'wagmi'
import { sepolia } from 'wagmi/chains'
import type { Chain } from 'viem'

const metadata = {
  name: 'Solida',
  description: 'Stablecoin wallet demo for USDC, USDT and DAI on Sepolia',
  url: window.location.origin,
  icons: [`${window.location.origin}/favicon.svg`],
}

export const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID

if (!projectId) {
  throw new Error(
    'Missing VITE_WALLETCONNECT_PROJECT_ID. Copy .env.example to .env and set a WalletConnect Cloud project id.',
  )
}

export const chains = [sepolia] as const satisfies readonly [Chain, ...Chain[]]

const sepoliaRpcUrl = import.meta.env.VITE_SEPOLIA_RPC_URL

export const wagmiConfig = defaultWagmiConfig({
  chains,
  projectId,
  metadata,
  // Omit the key entirely when unset: `transports: undefined` would override
  // Web3Modal's default transports.
  ...(sepoliaRpcUrl && {
    transports: { [sepolia.id]: http(sepoliaRpcUrl) },
  }),
  enableWalletConnect: true,
  enableInjected: true,
  enableEIP6963: true,
  enableCoinbase: false,
  auth: { email: false, socials: [] },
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
