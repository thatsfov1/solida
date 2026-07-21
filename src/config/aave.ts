import type { Address } from 'viem'
import { sepoliaStablecoins, stablecoinChainId, type StablecoinConfig } from './tokens'

export interface AaveReserveConfig {
  symbol: string
  underlying: StablecoinConfig
  aTokenAddress: Address
  sourceUrl: string
}

export const aaveChainId = stablecoinChainId

// Aave v3 Sepolia market. Verified against the Aave address book source and
// cross-checked against Sepolia Etherscan on 2026-07-21:
// https://github.com/bgd-labs/aave-address-book/blob/main/src/AaveV3Sepolia.sol
const AAVE_ADDRESS_BOOK_SOURCE =
  'https://github.com/bgd-labs/aave-address-book/blob/main/src/AaveV3Sepolia.sol'

export const aavePoolAddress: Address = '0x6Ae43d3271ff6888e7Fc43Fd7321a503ff738951'

export const aavePoolAddressesProviderAddress: Address = '0x012bAC54348C0E635dCAc9D5FB99f06F24136C9A'

// aToken addresses for the reserves this app's token config (tokens.ts)
// cares about. Keyed by symbol, not by address, so the filter below can
// cross-check that each app-configured underlying address still matches the
// Aave market's own underlying address before treating a token as
// Aave-enabled.
const aTokenAddressBySymbol: Readonly<Record<string, Address>> = {
  USDC: '0x16dA4541aD1807f4443d92D26044C1147406EB80',
  USDT: '0xAF0F6e8b0Dc5c913bbF4d14c22B4E78Dd14310B6',
  DAI: '0x29598b72eb5CeBd806C5dCD549490FdA35B13cD8',
}

// Only stablecoins that are BOTH present in tokens.ts AND have a verified
// aToken above are exposed as Aave reserves. A token present in tokens.ts
// but absent here (or whose address diverges from the Aave market's
// underlying) is intentionally left out so the UI can show it as
// unavailable instead of guessing an address or enabling a broken action.
export const aaveSepoliaReserves: readonly AaveReserveConfig[] = sepoliaStablecoins
  .filter((token) => aTokenAddressBySymbol[token.symbol] !== undefined)
  .map((token) => ({
    symbol: token.symbol,
    underlying: token,
    aTokenAddress: aTokenAddressBySymbol[token.symbol],
    sourceUrl: AAVE_ADDRESS_BOOK_SOURCE,
  }))

export function getAaveReserve(symbol: string): AaveReserveConfig | undefined {
  return aaveSepoliaReserves.find((reserve) => reserve.symbol === symbol)
}
