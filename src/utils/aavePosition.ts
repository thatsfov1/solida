import type { AaveReserveConfig } from '../config/aave'
import { aaveHistoryLimit } from '../config/history'
import type { StablecoinConfig } from '../config/tokens'
import type { HistoryTransaction } from '../types/transaction'

// Whether the Aave subgraph's supply/withdraw history can be trusted enough
// to derive a net-principal figure from it. All four flags are global (the
// subgraph query has no reserve filter), so they apply uniformly to every
// reserve's position, not just one.
export interface AaveHistoryReliability {
  // False when no subgraph endpoint is configured at all.
  isConfigured: boolean
  isError: boolean
  isLoading: boolean
  // True once either side (supply or withdraw) returned exactly
  // `aaveHistoryLimit` events - the query has no reserve filter, so this
  // means the user's combined activity may exceed what was fetched, and
  // older events for a lower-activity reserve could be silently missing.
  possiblyTruncated: boolean
}

export function isHistoryReliable(reliability: AaveHistoryReliability): boolean {
  return (
    reliability.isConfigured &&
    !reliability.isError &&
    !reliability.isLoading &&
    !reliability.possiblyTruncated
  )
}

export type YieldEstimate =
  | { status: 'available'; amountRaw: bigint }
  | { status: 'unavailable'; reason: string }

export interface AavePosition {
  token: StablecoinConfig
  // Undefined when this token has no verified Aave Sepolia aToken (see
  // config/aave.ts) - it's wallet-only, never enrolled in Aave at all.
  reserve: AaveReserveConfig | undefined
  walletBalance: bigint | undefined
  walletBalanceError: boolean
  // Principal plus accrued interest in one rebasing figure - see
  // useAaveReserveData.ts.
  aTokenBalance: bigint | undefined
  aTokenBalanceError: boolean
  // Sum of verified on-chain supply/withdraw amounts. Undefined whenever the
  // history behind it isn't reliable (see AaveHistoryReliability) rather
  // than silently defaulting to zero.
  suppliedTotal: bigint | undefined
  withdrawnTotal: bigint | undefined
  netPrincipal: bigint | undefined
  yield: YieldEstimate
}

// Sums verified on-chain amounts only - never a running/cached figure, and
// never touched by the values in `amount` inputs beyond what the caller
// already filtered to one reserve.
export function calculateNetPrincipal(
  supplyEvents: readonly HistoryTransaction[],
  withdrawEvents: readonly HistoryTransaction[],
): { suppliedTotal: bigint; withdrawnTotal: bigint; netPrincipal: bigint } {
  const suppliedTotal = supplyEvents.reduce((sum, event) => sum + event.amountRaw, 0n)
  const withdrawnTotal = withdrawEvents.reduce((sum, event) => sum + event.amountRaw, 0n)
  return { suppliedTotal, withdrawnTotal, netPrincipal: suppliedTotal - withdrawnTotal }
}

// Estimated only: a wallet that has ever received or sent aTokens directly
// (a plain ERC-20 transfer, outside supply/withdraw) will make this diverge
// from actual accrued interest, since that transfer changes aTokenBalance
// without a matching supply/withdraw event. This is never presented as
// exact or guaranteed - see AavePositionsTable's copy.
export function calculateEstimatedYield(
  aTokenBalance: bigint | undefined,
  aTokenBalanceError: boolean,
  netPrincipal: bigint | undefined,
  reliability: AaveHistoryReliability,
): YieldEstimate {
  if (!reliability.isConfigured) {
    return {
      status: 'unavailable',
      reason: 'No Aave history source is configured, so net principal cannot be verified.',
    }
  }
  if (reliability.isError) {
    return {
      status: 'unavailable',
      reason: 'Aave supply/withdraw history failed to load, so yield cannot be verified right now.',
    }
  }
  if (reliability.isLoading) {
    return { status: 'unavailable', reason: 'Aave supply/withdraw history is still loading.' }
  }
  if (reliability.possiblyTruncated) {
    return {
      status: 'unavailable',
      reason: `Only the most recent ${aaveHistoryLimit} supply/withdraw events are indexed across all reserves; older history may be missing, so principal can't be verified.`,
    }
  }
  if (aTokenBalanceError) {
    return { status: 'unavailable', reason: 'Current aToken balance failed to load.' }
  }
  if (aTokenBalance === undefined) {
    return { status: 'unavailable', reason: 'Current aToken balance is still loading.' }
  }
  if (netPrincipal === undefined) {
    return { status: 'unavailable', reason: 'Net principal is unavailable.' }
  }
  return { status: 'available', amountRaw: aTokenBalance - netPrincipal }
}

export interface CalculateAavePositionParams {
  token: StablecoinConfig
  reserve: AaveReserveConfig
  walletBalance: bigint | undefined
  walletBalanceError: boolean
  aTokenBalance: bigint | undefined
  aTokenBalanceError: boolean
  // Pre-filtered to this reserve's underlying asset only.
  supplyEvents: readonly HistoryTransaction[]
  withdrawEvents: readonly HistoryTransaction[]
  reliability: AaveHistoryReliability
}

export function calculateAavePosition(params: CalculateAavePositionParams): AavePosition {
  const {
    token,
    reserve,
    walletBalance,
    walletBalanceError,
    aTokenBalance,
    aTokenBalanceError,
    supplyEvents,
    withdrawEvents,
    reliability,
  } = params

  const reliable = isHistoryReliable(reliability)
  const { suppliedTotal, withdrawnTotal, netPrincipal } = reliable
    ? calculateNetPrincipal(supplyEvents, withdrawEvents)
    : { suppliedTotal: undefined, withdrawnTotal: undefined, netPrincipal: undefined }

  return {
    token,
    reserve,
    walletBalance,
    walletBalanceError,
    aTokenBalance,
    aTokenBalanceError,
    suppliedTotal,
    withdrawnTotal,
    netPrincipal,
    yield: calculateEstimatedYield(aTokenBalance, aTokenBalanceError, netPrincipal, reliability),
  }
}

// For a stablecoin with no verified Aave Sepolia reserve at all (see
// config/aave.ts) - distinct from "reserve exists but data hasn't loaded".
export function walletOnlyPosition(
  token: StablecoinConfig,
  walletBalance: bigint | undefined,
  walletBalanceError: boolean,
): AavePosition {
  return {
    token,
    reserve: undefined,
    walletBalance,
    walletBalanceError,
    aTokenBalance: undefined,
    aTokenBalanceError: false,
    suppliedTotal: undefined,
    withdrawnTotal: undefined,
    netPrincipal: undefined,
    yield: { status: 'unavailable', reason: `${token.symbol} is not available on the Aave Sepolia market.` },
  }
}
