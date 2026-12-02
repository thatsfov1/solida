import { createWeb3Modal, defaultWagmiConfig } from '@web3modal/wagmi/react'
import { QueryClient } from '@tanstack/react-query'
import { http } from 'wagmi'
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
  // Explicit connector set: WalletConnect, injected and EIP-6963 only.
  // Coinbase and the email/social auth connector are turned off (see
  // @web3modal/base .../wagmi/utils/defaultConfig.js: `enableCoinbase`, and
  // `auth.email` / `auth.socials` - the auth connector is created when either
  // is truthy/non-empty, so both must be disabled).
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
