import { sepolia } from 'wagmi/chains'
import type { Address } from 'viem'

export interface StablecoinConfig {
  symbol: string
  name: string
  address: Address
  decimals: number
  explorerUrl: string
}

export const stablecoinChainId = sepolia.id

export const sepoliaExplorerBaseUrl = 'https://sepolia.etherscan.io'

export function getExplorerTxUrl(txHash: string): string {
  return `${sepoliaExplorerBaseUrl}/tx/${txHash}`
}

// Stablecoin balances are only wired up for Sepolia (the development network).
// These are the underlying tokens of the Aave v3 Sepolia testnet market
// (TestnetMintableERC20), not the tokens' respective official issuers -
// neither Tether nor MakerDAO maintain a Sepolia deployment. Addresses are
// taken from the Aave address book and cross-checked on-chain (decimals()
// and symbol() were called against each address below on 2026-07-19):
// https://github.com/bgd-labs/aave-address-book/blob/main/src/AaveV3Sepolia.sol
//
// Circle does maintain a separate official Sepolia USDC deployment
// (0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238, see
// https://developers.circle.com/stablecoins/usdc-contract-addresses), but it
// is not used here: this project's planned Aave supply/withdraw module reads
// and writes the Aave market's own underlying assets, so USDC needs to match
// USDT and DAI as tokens actually accepted by that market.
export const sepoliaStablecoins: readonly StablecoinConfig[] = [
  {
    symbol: 'USDC',
    name: 'USD Coin (Aave Sepolia testnet)',
    address: '0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8',
    decimals: 6,
    explorerUrl: 'https://sepolia.etherscan.io/address/0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8',
  },
  {
    symbol: 'USDT',
    name: 'Tether USD (Aave Sepolia testnet)',
    address: '0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0',
    decimals: 6,
    explorerUrl: 'https://sepolia.etherscan.io/address/0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0',
  },
  {
    symbol: 'DAI',
    name: 'Dai Stablecoin (Aave Sepolia testnet)',
    address: '0xFF34B3d4Aee8ddCd6F9AFFFB6Fe49bD371b8a357',
    decimals: 18,
    explorerUrl: 'https://sepolia.etherscan.io/address/0xFF34B3d4Aee8ddCd6F9AFFFB6Fe49bD371b8a357',
  },
] as const
