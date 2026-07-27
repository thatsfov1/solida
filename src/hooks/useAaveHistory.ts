import { useMemo } from 'react'
import { useQuery } from '@apollo/client/react'
import { useConnection } from 'wagmi'
import { aaveApolloClient, isAaveSubgraphConfigured } from '../config/apollo'
import { aaveHistoryLimit, historyChainId } from '../config/history'
import {
  AAVE_USER_HISTORY_QUERY,
  normalizeAaveEvent,
  type AaveUserHistoryData,
  type AaveUserHistoryVars,
} from '../services/aaveSubgraph'
import type { HistoryTransaction } from '../types/transaction'
import { isWrongNetwork as checkWrongNetwork } from '../utils/networkGuard'

export interface UseAaveHistoryResult {
  transactions: HistoryTransaction[]
  isLoading: boolean
  isError: boolean
  errorMessage: string | undefined
  isUnavailable: boolean
  refetch: () => void
}

export function useAaveHistory(): UseAaveHistoryResult {
  const { address, isConnected, chainId } = useConnection()
  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, historyChainId)
  const shouldQuery = isAaveSubgraphConfigured && isConnected && !isWrongNetwork && address !== undefined

  const { data, loading, error, refetch } = useQuery<AaveUserHistoryData, AaveUserHistoryVars>(
    AAVE_USER_HISTORY_QUERY,
    {
      client: aaveApolloClient,
      variables: { user: (address ?? '').toLowerCase(), first: aaveHistoryLimit },
      skip: !shouldQuery,
      fetchPolicy: 'cache-and-network',
    },
  )

  const transactions = useMemo(() => {
    if (!data?.user) return []
    return [
      ...data.user.supplyHistory.map((event) => normalizeAaveEvent(event, 'supply')),
      ...data.user.redeemUnderlyingHistory.map((event) => normalizeAaveEvent(event, 'withdraw')),
    ]
  }, [data])

  return {
    transactions,
    isLoading: shouldQuery && loading,
    isError: shouldQuery && Boolean(error),
    errorMessage: error?.message,
    isUnavailable: !isAaveSubgraphConfigured,
    refetch: () => {
      void refetch()
    },
  }
}
