import { useMemo } from 'react'
import { zeroAddress } from 'viem'
import { useConnection, useReadContracts } from 'wagmi'
import { erc20BalanceOfAbi } from '../config/erc20Abi'
import { sepoliaStablecoins, stablecoinChainId, type StablecoinConfig } from '../config/tokens'
import { isWrongNetwork as checkWrongNetwork } from '../utils/networkGuard'

export interface StablecoinBalance {
  token: StablecoinConfig
  balance: bigint | undefined
  isError: boolean
}

export interface UseStablecoinBalancesResult {
  balances: StablecoinBalance[]
  isConnected: boolean
  isWrongNetwork: boolean
  isLoading: boolean
  isError: boolean
  refetch: () => void
}

export function useStablecoinBalances(): UseStablecoinBalancesResult {
  const { address, isConnected, chainId } = useConnection()
  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, stablecoinChainId)
  const shouldRead = isConnected && !isWrongNetwork && address !== undefined

  const contracts = useMemo(
    () =>
      sepoliaStablecoins.map((token) => ({
        address: token.address,
        abi: erc20BalanceOfAbi,
        functionName: 'balanceOf',
        args: [address ?? zeroAddress] as const,
        chainId: stablecoinChainId,
      })),
    [address],
  )

  const { data, isLoading, isError, isFetching, refetch } = useReadContracts({
    contracts,
    allowFailure: true,
    query: { enabled: shouldRead },
  })

  const balances: StablecoinBalance[] = sepoliaStablecoins.map((token, index) => {
    const result = data?.[index]
    return {
      token,
      balance: result?.status === 'success' ? result.result : undefined,
      isError: result?.status === 'failure',
    }
  })

  return {
    balances,
    isConnected,
    isWrongNetwork,
    isLoading: shouldRead && (isLoading || isFetching),
    isError: shouldRead && isError,
    refetch,
  }
}
