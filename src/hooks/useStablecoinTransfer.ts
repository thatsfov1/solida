import { useEffect, useMemo, useRef } from 'react'
import {
  BaseError,
  ContractFunctionRevertedError,
  UserRejectedRequestError,
  type Address,
  type Hash,
} from 'viem'
import { useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { erc20TransferAbi } from '../config/erc20Abi'
import { stablecoinChainId, type StablecoinConfig } from '../config/tokens'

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

function describeError(error: unknown): string {
  if (error instanceof BaseError) {
    const rejection = error.walk((e) => e instanceof UserRejectedRequestError)
    if (rejection) {
      return 'Transaction rejected in wallet.'
    }

    const revert = error.walk((e) => e instanceof ContractFunctionRevertedError)
    if (revert instanceof ContractFunctionRevertedError) {
      return revert.reason
        ? `Transaction reverted: ${revert.reason}`
        : 'Transaction reverted by the token contract.'
    }

    return error.shortMessage || 'Transaction failed. Please try again.'
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Transaction failed. Please try again.'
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
    if (writeStatus === 'idle') return 'idle'
    if (writeStatus === 'pending') return 'wallet_confirmation'
    if (writeStatus === 'error') return 'error'
    // writeStatus === 'success': hash exists, now tracking confirmation.
    if (receiptStatus === 'error') return 'error'
    if (receiptStatus === 'success') return 'success'
    return 'pending'
  }, [writeStatus, receiptStatus])

  const errorMessage = useMemo(() => {
    if (writeStatus === 'error') return describeError(writeError)
    if (receiptStatus === 'error') return describeError(receiptError)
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
