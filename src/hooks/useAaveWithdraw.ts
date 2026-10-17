import { useEffect, useMemo, useRef, useState } from 'react'
import type { Address, Hash } from 'viem'
import { useWaitForTransactionReceipt, useWriteContract, usePublicClient } from 'wagmi'
import { aavePoolAddress } from '../config/aave'
import { aavePoolWithdrawAbi } from '../config/aaveAbi'
import { stablecoinChainId, type StablecoinConfig } from '../config/tokens'
import { describeContractError } from '../utils/describeContractError'
import { deriveTransactionPhase } from '../utils/transactionPhase'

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

// Same margin/reasoning as useAaveSupply.ts: estimating gas ourselves and
// passing it explicitly prevents the connected wallet from substituting an
// oversized fallback gas limit when its own estimation fails, which some
// wallets do instead of surfacing the revert reason.
const GAS_ESTIMATE_BUFFER_PERCENT = 120n

// Without a public client we can't estimate gas, so we refuse to send rather
// than fall back to the wallet's own (unreliable) estimation described above.
const NETWORK_CLIENT_UNAVAILABLE_ERROR = 'Network client unavailable. Try again.'

export function useAaveWithdraw(options: UseAaveWithdrawOptions = {}): UseAaveWithdrawResult {
  const { onConfirmed } = options
  const onConfirmedRef = useRef(onConfirmed)
  useEffect(() => {
    onConfirmedRef.current = onConfirmed
  })

  const publicClient = usePublicClient({ chainId: stablecoinChainId })

  // Set when gas estimation itself fails (the call would revert) - kept
  // separate from the write/receipt hook's own error state since it can
  // happen before the write is ever submitted.
  const [simulateError, setSimulateError] = useState<unknown>(undefined)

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
    if (simulateError !== undefined) return 'error'
    const phase = deriveTransactionPhase(writeStatus, receiptStatus)
    return phase === 'confirming' ? 'withdraw_pending' : phase
  }, [simulateError, writeStatus, receiptStatus])

  const errorMessage = useMemo(() => {
    if (simulateError !== undefined) return describeContractError(simulateError)
    if (writeStatus === 'error') return describeContractError(writeError)
    if (receiptStatus === 'error') return describeContractError(receiptError)
    return undefined
  }, [simulateError, writeStatus, writeError, receiptStatus, receiptError])

  async function withdraw({ token, amount, to }: AaveWithdrawParams) {
    setSimulateError(undefined)

    const withdrawArgs = {
      address: aavePoolAddress,
      abi: aavePoolWithdrawAbi,
      functionName: 'withdraw' as const,
      args: [token.address, amount, to] as const,
      chainId: stablecoinChainId,
    }

    if (!publicClient) {
      setSimulateError(new Error(NETWORK_CLIENT_UNAVAILABLE_ERROR))
      return
    }

    try {
      const estimate = await publicClient.estimateContractGas({ ...withdrawArgs, account: to })
      writeContract({ ...withdrawArgs, gas: (estimate * GAS_ESTIMATE_BUFFER_PERCENT) / 100n })
    } catch (error) {
      setSimulateError(error)
    }
  }

  return { status, errorMessage, txHash, withdraw, reset: resetWrite }
}
