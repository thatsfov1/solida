import { useEffect, useMemo, useRef } from 'react'
import type { Address, Hash } from 'viem'
import { useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { aavePoolAddress } from '../config/aave'
import { aavePoolWithdrawAbi } from '../config/aaveAbi'
import { stablecoinChainId, type StablecoinConfig } from '../config/tokens'
import { describeContractError } from '../utils/describeContractError'

export type AaveWithdrawStatus = 'idle' | 'wallet_confirmation' | 'withdraw_pending' | 'success' | 'error'

export interface AaveWithdrawParams {
  token: StablecoinConfig
  // Pass viem's `maxUint256` to withdraw the full supplied balance - Aave's
  // documented convention for "withdraw all" (see SupplyLogic.executeWithdraw
  // in aave-v3-origin), which avoids a stale-amount race against interest
  // that accrues between reading the aToken balance and the tx confirming.
  amount: bigint
  to: Address
}

export interface UseAaveWithdrawOptions {
  onConfirmed?: () => void
}

export interface UseAaveWithdrawResult {
  status: AaveWithdrawStatus
  errorMessage: string | undefined
  txHash: Hash | undefined
  withdraw: (params: AaveWithdrawParams) => void
  reset: () => void
}

export function useAaveWithdraw(options: UseAaveWithdrawOptions = {}): UseAaveWithdrawResult {
  const { onConfirmed } = options
  const onConfirmedRef = useRef(onConfirmed)
  useEffect(() => {
    onConfirmedRef.current = onConfirmed
  })

  const {
    writeContract,
    data: txHash,
    status: writeStatus,
    error: writeError,
    reset: resetWrite,
  } = useWriteContract()

  const { status: receiptStatus, error: receiptError } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: stablecoinChainId,
    query: { enabled: txHash !== undefined },
  })

  useEffect(() => {
    if (txHash !== undefined && receiptStatus === 'success') {
      onConfirmedRef.current?.()
    }
  }, [txHash, receiptStatus])

  const status: AaveWithdrawStatus = useMemo(() => {
    if (writeStatus === 'idle') return 'idle'
    if (writeStatus === 'pending') return 'wallet_confirmation'
    if (writeStatus === 'error') return 'error'
    if (receiptStatus === 'error') return 'error'
    if (receiptStatus === 'success') return 'success'
    return 'withdraw_pending'
  }, [writeStatus, receiptStatus])

  const errorMessage = useMemo(() => {
    if (writeStatus === 'error') return describeContractError(writeError)
    if (receiptStatus === 'error') return describeContractError(receiptError)
    return undefined
  }, [writeStatus, writeError, receiptStatus, receiptError])

  function withdraw({ token, amount, to }: AaveWithdrawParams) {
    writeContract({
      address: aavePoolAddress,
      abi: aavePoolWithdrawAbi,
      functionName: 'withdraw',
      args: [token.address, amount, to],
      chainId: stablecoinChainId,
    })
  }

  return { status, errorMessage, txHash, withdraw, reset: resetWrite }
}
