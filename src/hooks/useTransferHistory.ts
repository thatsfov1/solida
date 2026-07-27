import { useMemo } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useConnection } from 'wagmi'
import { etherscanApiKey, historyChainId, historyPageSize } from '../config/history'
import { sepoliaStablecoins } from '../config/tokens'
import { EtherscanApiError, fetchErc20Transfers, type EtherscanTransfer } from '../services/etherscan'
import { normalizeEtherscanTransfer } from '../services/etherscanNormalize'
import type { HistoryTransaction } from '../types/transaction'
import { isWrongNetwork as checkWrongNetwork } from '../utils/networkGuard'

export interface UseTransferHistoryResult {
  transactions: HistoryTransaction[]
  isLoading: boolean
  isError: boolean
  errorMessage: string | undefined
  hasMore: boolean
  isFetchingMore: boolean
  fetchMore: () => void
  missingApiKey: boolean
  refetch: () => void
}

export function useTransferHistory(): UseTransferHistoryResult {
  const { address, isConnected, chainId } = useConnection()
  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, historyChainId)
  const shouldFetch = isConnected && !isWrongNetwork && address !== undefined && Boolean(etherscanApiKey)

  const stablecoinAddresses = useMemo(
    () => new Set(sepoliaStablecoins.map((token) => token.address.toLowerCase())),
    [],
  )

  const query = useInfiniteQuery<EtherscanTransfer[]>({
    queryKey: ['transfer-history', historyChainId, address],
    queryFn: ({ pageParam, signal }) =>
      fetchErc20Transfers({
        address: address!,
        chainId: historyChainId,
        apiKey: etherscanApiKey!,
        page: pageParam as number,
        offset: historyPageSize,
        sort: 'desc',
        signal,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === historyPageSize ? allPages.length + 1 : undefined,
    enabled: shouldFetch,
  })

  const transactions = useMemo(() => {
    if (!query.data || address === undefined) return []
    return query.data.pages
      .flat()
      .filter((row) => stablecoinAddresses.has(row.contractAddress.toLowerCase()))
      .map((row) => normalizeEtherscanTransfer(row, address))
  }, [query.data, address, stablecoinAddresses])

  const error = query.error
  const errorMessage =
    error instanceof EtherscanApiError
      ? error.message
      : error
        ? 'Could not load transfer history.'
        : undefined

  return {
    transactions,
    isLoading: shouldFetch && query.isLoading,
    isError: shouldFetch && query.isError,
    errorMessage,
    hasMore: query.hasNextPage ?? false,
    isFetchingMore: query.isFetchingNextPage,
    fetchMore: () => {
      void query.fetchNextPage()
    },
    missingApiKey: isConnected && !isWrongNetwork && !etherscanApiKey,
    refetch: () => {
      void query.refetch()
    },
  }
}
