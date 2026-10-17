import { useEffect, useMemo, useRef } from 'react'
import type { Address, Hash } from 'viem'
import { useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { erc20TransferAbi } from '../config/erc20Abi'
import { stablecoinChainId, type StablecoinConfig } from '../config/tokens'
import { describeContractError } from '../utils/describeContractError'
import { deriveTransactionPhase } from '../utils/transactionPhase'

export type TransferStatus = 'idle' | 'wallet_confirmation' | 'pending' | 'success' | 'error'

export interface TransferParams {
  token: StablecoinConfig
  recipient: Address
  amount: bigint
}

export interface UseStablecoinTransferOptions {
  // Called once, when a submitted transaction is confirmed on-chain.
  onConfirmed?: () => void
}

export interface UseStablecoinTransferResult {
  status: TransferStatus
  errorMessage: string | undefined
  txHash: Hash | undefined
  transfer: (params: TransferParams) => void
  reset: () => void
}

export function useStablecoinTransfer(
  options: UseStablecoinTransferOptions = {},
): UseStablecoinTransferResult {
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

  const {
    status: receiptStatus,
    error: receiptError,
  } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: stablecoinChainId,
    query: { enabled: txHash !== undefined },
  })

  useEffect(() => {
    if (txHash !== undefined && receiptStatus === 'success') {
      onConfirmedRef.current?.()
    }
  }, [txHash, receiptStatus])

  const status: TransferStatus = useMemo(() => {
    const phase = deriveTransactionPhase(writeStatus, receiptStatus)
    return phase === 'confirming' ? 'pending' : phase
  }, [writeStatus, receiptStatus])

  const errorMessage = useMemo(() => {
    if (writeStatus === 'error') return describeContractError(writeError)
    if (receiptStatus === 'error') return describeContractError(receiptError)
    return undefined
  }, [writeStatus, writeError, receiptStatus, receiptError])

  function transfer({ token, recipient, amount }: TransferParams) {
    writeContract({
      address: token.address,
      abi: erc20TransferAbi,
      functionName: 'transfer',
      args: [recipient, amount],
      chainId: stablecoinChainId,
    })
  }

  return { status, errorMessage, txHash, transfer, reset: resetWrite }
}
