import type { AavePosition } from './aavePosition'
import { formatTokenAmount } from './formatTokenAmount'

// Common decimal precision every reserve's amount is scaled to before being
// summed across tokens with different `decimals` (USDC/USDT: 6, DAI: 18).
// 18 covers every configured stablecoin without losing precision.
export const NOMINAL_DECIMALS = 18

// Scales a raw token amount to NOMINAL_DECIMALS using only integer
// arithmetic (bigint), never Number()/parseFloat - see formatTokenAmount.ts
// for the equivalent at the presentation boundary.
export function toNominalUnits(amountRaw: bigint, decimals: number): bigint {
  if (decimals === NOMINAL_DECIMALS) return amountRaw
  if (decimals > NOMINAL_DECIMALS) return amountRaw / 10n ** BigInt(decimals - NOMINAL_DECIMALS)
  return amountRaw * 10n ** BigInt(NOMINAL_DECIMALS - decimals)
}

export type NominalAggregate =
  | { status: 'available'; amountRaw: bigint }
  | { status: 'unavailable'; reason: string }

export interface NominalAggregateEntry {
  amount: bigint | undefined
  decimals: number
  // True if this entry should mark the whole aggregate unavailable rather
  // than simply contributing zero (e.g. a failed read, or yield that
  // couldn't be verified) - see the callers below for how each field is
  // mapped in.
  blocked: boolean
}

// A blended total across differently-denominated stablecoins is only ever
// honest to show labeled as a *nominal* figure - it assumes each stablecoin
// holds its $1 peg, not a live price feed (this app has none). Any blocked
// or not-yet-loaded entry makes the whole total unavailable rather than
// silently under-reporting it.
// Presentation-boundary formatting for a nominal amountRaw (NOMINAL_DECIMALS
// scale) - shared so every screen that shows a blended nominal total (the
// dashboard overview, the wallet portfolio summary) renders it identically.
export function formatNominalAmount(amountRaw: bigint): string {
  const isNegative = amountRaw < 0n
  const magnitude = isNegative ? -amountRaw : amountRaw
  const formatted = formatTokenAmount(magnitude, NOMINAL_DECIMALS, 2)
  // Non-zero below one cent: "<$0.01" (sign first for negatives: "-<$0.01").
  if (formatted.startsWith('<')) return `${isNegative ? '-' : ''}<$${formatted.slice(1)}`
  return `${isNegative ? '-' : ''}$${formatted}`
}

export function aggregateNominal(
  entries: readonly NominalAggregateEntry[],
  unavailableReason: string,
): NominalAggregate {
  if (entries.length === 0) {
    return { status: 'unavailable', reason: unavailableReason }
  }
  if (entries.some((entry) => entry.blocked || entry.amount === undefined)) {
    return { status: 'unavailable', reason: unavailableReason }
  }
  const amountRaw = entries.reduce(
    (sum, entry) => sum + toNominalUnits(entry.amount as bigint, entry.decimals),
    0n,
  )
  return { status: 'available', amountRaw }
}

export interface DashboardNominalSummary {
  walletNominal: NominalAggregate
  suppliedNominal: NominalAggregate
  yieldNominal: NominalAggregate
}

// Builds the dashboard's three headline totals from already-calculated
// per-token positions (see aavePosition.ts). Kept as a pure function over
// AavePosition[] so it's testable without any hook/query mocking.
export function summarizeNominal(positions: readonly AavePosition[]): DashboardNominalSummary {
  const walletEntries: NominalAggregateEntry[] = positions.map((position) => ({
    amount: position.walletBalance,
    decimals: position.token.decimals,
    blocked: position.walletBalanceError,
  }))

  const aaveEnabled = positions.filter((position) => position.reserve !== undefined)

  const suppliedEntries: NominalAggregateEntry[] = aaveEnabled.map((position) => ({
    amount: position.aTokenBalance,
    decimals: position.token.decimals,
    blocked: position.aTokenBalanceError,
  }))

  const yieldEntries: NominalAggregateEntry[] = aaveEnabled.map((position) => ({
    amount: position.yield.status === 'available' ? position.yield.amountRaw : undefined,
    decimals: position.token.decimals,
    blocked: position.yield.status === 'unavailable',
  }))

  const noReservesReason = 'No supported reserves are available on the Aave Sepolia market.'

  return {
    walletNominal: aggregateNominal(walletEntries, 'Wallet balances are still loading or unavailable.'),
    suppliedNominal: aggregateNominal(
      suppliedEntries,
      aaveEnabled.length === 0 ? noReservesReason : 'Aave balances are still loading or unavailable.',
    ),
    yieldNominal: aggregateNominal(
      yieldEntries,
      aaveEnabled.length === 0
        ? noReservesReason
        : 'Estimated yield is unavailable for at least one reserve - see the notes below.',
    ),
  }
}
