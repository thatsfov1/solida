import { useMemo } from 'react'
import { isAddressEqual } from 'viem'
import { useConnection } from 'wagmi'
import { getAaveReserve } from '../config/aave'
import { aaveHistoryLimit } from '../config/history'
import { sepoliaStablecoins, stablecoinChainId } from '../config/tokens'
import type { HistoryTransaction } from '../types/transaction'
import {
  calculateAavePosition,
  walletOnlyPosition,
  type AaveHistoryReliability,
  type AavePosition,
} from '../utils/aavePosition'
import { summarizeNominal, type DashboardNominalSummary } from '../utils/dashboardAggregate'
import { isWrongNetwork as checkWrongNetwork } from '../utils/networkGuard'
import { useAaveHistory } from './useAaveHistory'
import { useAaveReserveData } from './useAaveReserveData'
import { useStablecoinBalances } from './useStablecoinBalances'

export interface UseDashboardDataResult {
  isConnected: boolean
  isWrongNetwork: boolean
  positions: AavePosition[]
  summary: DashboardNominalSummary
  isBalancesLoading: boolean
  isBalancesError: boolean
  refetchBalances: () => void
  history: {
    events: HistoryTransaction[]
    isLoading: boolean
    isError: boolean
    errorMessage: string | undefined
    isUnavailable: boolean
    possiblyTruncated: boolean
    refetch: () => void
  }
}

// Combines wallet balances, Aave aToken balances, and Aave subgraph history
// (three already-existing, independently-fetched hooks - no new network
// clients) into per-token positions and dashboard-level summaries. Each
// source's loading/error state stays visible on `history` vs
// `isBalancesLoading`/`isBalancesError` so one failing never hides another's
// data - see DashboardPage for how that's rendered.
export function useDashboardData(): UseDashboardDataResult {
  const { isConnected, chainId } = useConnection()
  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, stablecoinChainId)

  const wallet = useStablecoinBalances()
  const aaveReserves = useAaveReserveData()
  const aaveHistory = useAaveHistory()

  const supplyCount = useMemo(
    () => aaveHistory.transactions.filter((tx) => tx.operation === 'supply').length,
    [aaveHistory.transactions],
  )
  const withdrawCount = useMemo(
    () => aaveHistory.transactions.filter((tx) => tx.operation === 'withdraw').length,
    [aaveHistory.transactions],
  )

  const reliability = useMemo<AaveHistoryReliability>(
    () => ({
      isConfigured: !aaveHistory.isUnavailable,
      isError: aaveHistory.isError,
      isLoading: aaveHistory.isLoading,
      possiblyTruncated: supplyCount >= aaveHistoryLimit || withdrawCount >= aaveHistoryLimit,
    }),
    [aaveHistory.isUnavailable, aaveHistory.isError, aaveHistory.isLoading, supplyCount, withdrawCount],
  )

  const positions = useMemo<AavePosition[]>(
    () =>
      sepoliaStablecoins.map((token) => {
        const reserve = getAaveReserve(token.symbol)
        const walletEntry = wallet.balances.find((entry) => entry.token.address === token.address)

        if (!reserve) {
          return walletOnlyPosition(token, walletEntry?.balance, walletEntry?.isError ?? false)
        }

        const reserveEntry = aaveReserves.reserves.find((entry) => entry.reserve.symbol === token.symbol)

        const supplyEvents = aaveHistory.transactions.filter(
          (tx) =>
            tx.operation === 'supply' &&
            tx.tokenAddress !== undefined &&
            isAddressEqual(tx.tokenAddress, reserve.underlying.address),
        )
        const withdrawEvents = aaveHistory.transactions.filter(
          (tx) =>
            tx.operation === 'withdraw' &&
            tx.tokenAddress !== undefined &&
            isAddressEqual(tx.tokenAddress, reserve.underlying.address),
        )

        return calculateAavePosition({
          token,
          reserve,
          walletBalance: walletEntry?.balance,
          walletBalanceError: walletEntry?.isError ?? false,
          aTokenBalance: reserveEntry?.aTokenBalance,
          aTokenBalanceError: reserveEntry?.isError ?? false,
          supplyEvents,
          withdrawEvents,
          reliability,
        })
      }),
    [wallet.balances, aaveReserves.reserves, aaveHistory.transactions, reliability],
  )

  const summary = useMemo(() => summarizeNominal(positions), [positions])

  return {
    isConnected,
    isWrongNetwork,
    positions,
    summary,
    isBalancesLoading: wallet.isLoading || aaveReserves.isLoading,
    isBalancesError: wallet.isError || aaveReserves.isError,
    refetchBalances: () => {
      wallet.refetch()
      aaveReserves.refetch()
    },
    history: {
      events: aaveHistory.transactions,
      isLoading: aaveHistory.isLoading,
      isError: aaveHistory.isError,
      errorMessage: aaveHistory.errorMessage,
      isUnavailable: aaveHistory.isUnavailable,
      possiblyTruncated: reliability.possiblyTruncated,
      refetch: aaveHistory.refetch,
    },
  }
}
