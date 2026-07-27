import { useMemo } from 'react'
import { zeroAddress } from 'viem'
import { useConnection, useReadContracts } from 'wagmi'
import { erc20AllowanceAbi, erc20BalanceOfAbi } from '../config/erc20Abi'
import { aavePoolAddress, aaveSepoliaReserves, type AaveReserveConfig } from '../config/aave'
import { stablecoinChainId } from '../config/tokens'
import { isWrongNetwork as checkWrongNetwork } from '../utils/networkGuard'

export interface AaveReserveData {
  reserve: AaveReserveConfig
  // aToken balanceOf(user): supplied principal plus accrued interest, since
  // aTokens are a single rebasing balance (see useAaveReserveData.ts note).
  aTokenBalance: bigint | undefined
  // Current allowance(user, aavePoolAddress) for the underlying asset.
  allowance: bigint | undefined
  isError: boolean
}

export interface UseAaveReserveDataResult {
  reserves: AaveReserveData[]
  isConnected: boolean
  isWrongNetwork: boolean
  isLoading: boolean
  isError: boolean
  refetch: () => void
}

export function useAaveReserveData(): UseAaveReserveDataResult {
  const { address, isConnected, chainId } = useConnection()
  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, stablecoinChainId)
  const shouldRead = isConnected && !isWrongNetwork && address !== undefined

  const contracts = useMemo(
    () =>
      aaveSepoliaReserves.flatMap((reserve) => [
        {
          address: reserve.aTokenAddress,
          abi: erc20BalanceOfAbi,
          functionName: 'balanceOf',
          args: [address ?? zeroAddress] as const,
          chainId: stablecoinChainId,
        },
        {
          address: reserve.underlying.address,
          abi: erc20AllowanceAbi,
          functionName: 'allowance',
          args: [address ?? zeroAddress, aavePoolAddress] as const,
          chainId: stablecoinChainId,
        },
      ]),
    [address],
  )

  const { data, isLoading, isError, isFetching, refetch } = useReadContracts({
    contracts,
    allowFailure: true,
    query: { enabled: shouldRead },
  })

  const reserves: AaveReserveData[] = aaveSepoliaReserves.map((reserve, index) => {
    const balanceResult = data?.[index * 2]
    const allowanceResult = data?.[index * 2 + 1]
    return {
      reserve,
      aTokenBalance: balanceResult?.status === 'success' ? balanceResult.result : undefined,
      allowance: allowanceResult?.status === 'success' ? allowanceResult.result : undefined,
      isError: balanceResult?.status === 'failure' || allowanceResult?.status === 'failure',
    }
  })

  return {
    reserves,
    isConnected,
    isWrongNetwork,
    isLoading: shouldRead && (isLoading || isFetching),
    isError: shouldRead && isError,
    refetch,
  }
}
