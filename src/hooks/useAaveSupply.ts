import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Address, Hash } from 'viem'
import { useWaitForTransactionReceipt, useWriteContract, usePublicClient } from 'wagmi'
import { aavePoolAddress } from '../config/aave'
import { aavePoolSupplyAbi } from '../config/aaveAbi'
import { erc20ApproveAbi } from '../config/erc20Abi'
import { stablecoinChainId, type StablecoinConfig } from '../config/tokens'
import { isNewApprovalConfirmation, needsApproval } from '../utils/aaveApproval'
import { describeContractError } from '../utils/describeContractError'

export type AaveSupplyStatus =
  | 'idle'
  | 'wallet_confirmation'
  | 'approval_pending'
  | 'supply_pending'
  | 'success'
  | 'error'

export interface AaveSupplyParams {
  token: StablecoinConfig
  amount: bigint
  onBehalfOf: Address
  // Current allowance(onBehalfOf, aavePoolAddress). Pass undefined when the
  // allowance hasn't loaded yet - that is treated as "approval required".
  allowance: bigint | undefined
}

export interface UseAaveSupplyOptions {
  onConfirmed?: () => void
  // Fired once per confirmed approve transaction, regardless of whether the
  // follow-up supply succeeds, so callers can refresh the on-chain allowance.
  onApproved?: () => void
}

export interface UseAaveSupplyResult {
  status: AaveSupplyStatus
  errorMessage: string | undefined
  approveTxHash: Hash | undefined
  supplyTxHash: Hash | undefined
  supply: (params: AaveSupplyParams) => void
  reset: () => void
}

// A margin on top of our own RPC's gas estimate before submitting. We pass
// this explicitly as `gas` on every write below instead of leaving it
// unset: some wallets, when their own gas estimation fails (e.g. because the
// call would revert), silently substitute a huge fallback gas limit rather
// than surfacing the revert - which providers like Infura then reject
// outright ("gas limit too high") instead of the real revert reason ever
// reaching the user. Estimating via our own public client sidesteps that
// entirely, and a failed estimate here surfaces the actual revert reason via
// `simulateError` below instead.
const GAS_ESTIMATE_BUFFER_PERCENT = 120n

// Without a public client we can't estimate gas, so we refuse to send rather
// than fall back to the wallet's own (unreliable) estimation described above.
const NETWORK_CLIENT_UNAVAILABLE_ERROR = 'Network client unavailable. Try again.'

// Supplying to Aave is a one- or two-transaction flow: an optional ERC-20
// `approve` (skipped when the current allowance already covers the amount),
// followed by the Aave Pool `supply` call. `phase` tracks which leg is
// active; it's the source of truth the derived `status` is built from.
export function useAaveSupply(options: UseAaveSupplyOptions = {}): UseAaveSupplyResult {
  const { onConfirmed, onApproved } = options
  const onConfirmedRef = useRef(onConfirmed)
  const onApprovedRef = useRef(onApproved)
  const lastApprovedHashRef = useRef<Hash | undefined>(undefined)
  useEffect(() => {
    onConfirmedRef.current = onConfirmed
    onApprovedRef.current = onApproved
  })

  const publicClient = usePublicClient({ chainId: stablecoinChainId })

  const [phase, setPhase] = useState<'idle' | 'approve' | 'supply'>('idle')
  // Set when gas estimation itself fails (the call would revert) - kept
  // separate from the write/receipt hooks' own error states since it can
  // happen before either write is ever submitted.
  const [simulateError, setSimulateError] = useState<unknown>(undefined)
  const pendingSupplyRef = useRef<{
    token: StablecoinConfig
    amount: bigint
    onBehalfOf: Address
  } | null>(null)

  const {
    writeContract: writeApprove,
    data: approveTxHash,
    status: approveWriteStatus,
    error: approveWriteError,
    reset: resetApproveWrite,
  } = useWriteContract()

  const { status: approveReceiptStatus, error: approveReceiptError } = useWaitForTransactionReceipt({
    hash: approveTxHash,
    chainId: stablecoinChainId,
    query: { enabled: approveTxHash !== undefined },
  })

  const {
    writeContract: writeSupply,
    data: supplyTxHash,
    status: supplyWriteStatus,
    error: supplyWriteError,
    reset: resetSupplyWrite,
  } = useWriteContract()

  const { status: supplyReceiptStatus, error: supplyReceiptError } = useWaitForTransactionReceipt({
    hash: supplyTxHash,
    chainId: stablecoinChainId,
    query: { enabled: supplyTxHash !== undefined },
  })

  const submitApprove = useCallback(
    async (token: StablecoinConfig, amount: bigint, account: Address) => {
      const approveArgs = {
        address: token.address,
        abi: erc20ApproveAbi,
        functionName: 'approve' as const,
        args: [aavePoolAddress, amount] as const,
        chainId: stablecoinChainId,
      }

      if (!publicClient) {
        setSimulateError(new Error(NETWORK_CLIENT_UNAVAILABLE_ERROR))
        return
      }

      try {
        const estimate = await publicClient.estimateContractGas({ ...approveArgs, account })
        writeApprove({ ...approveArgs, gas: (estimate * GAS_ESTIMATE_BUFFER_PERCENT) / 100n })
      } catch (error) {
        setSimulateError(error)
      }
    },
    [publicClient, writeApprove],
  )

  const submitSupply = useCallback(
    async (token: StablecoinConfig, amount: bigint, onBehalfOf: Address) => {
      const supplyArgs = {
        address: aavePoolAddress,
        abi: aavePoolSupplyAbi,
        functionName: 'supply' as const,
        args: [token.address, amount, onBehalfOf, 0] as const,
        chainId: stablecoinChainId,
      }

      if (!publicClient) {
        setSimulateError(new Error(NETWORK_CLIENT_UNAVAILABLE_ERROR))
        return
      }

      try {
        const estimate = await publicClient.estimateContractGas({ ...supplyArgs, account: onBehalfOf })
        writeSupply({ ...supplyArgs, gas: (estimate * GAS_ESTIMATE_BUFFER_PERCENT) / 100n })
      } catch (error) {
        setSimulateError(error)
      }
    },
    [publicClient, writeSupply],
  )

  // Once the approval transaction confirms, fire the queued supply call.
  useEffect(() => {
    if (phase === 'approve' && approveReceiptStatus === 'success' && pendingSupplyRef.current) {
      const { token, amount, onBehalfOf } = pendingSupplyRef.current
      pendingSupplyRef.current = null
      setPhase('supply')
      void submitSupply(token, amount, onBehalfOf)
    }
  }, [phase, approveReceiptStatus, submitSupply])

  // The allowance changes on-chain as soon as approve confirms, so refresh it
  // then - not only after supply succeeds, which may revert (e.g. code 51).
  useEffect(() => {
    if (isNewApprovalConfirmation(approveTxHash, approveReceiptStatus, lastApprovedHashRef.current)) {
      lastApprovedHashRef.current = approveTxHash
      onApprovedRef.current?.()
    }
  }, [approveTxHash, approveReceiptStatus])

  useEffect(() => {
    if (supplyTxHash !== undefined && supplyReceiptStatus === 'success') {
      onConfirmedRef.current?.()
    }
  }, [supplyTxHash, supplyReceiptStatus])

  const status: AaveSupplyStatus = useMemo(() => {
    if (simulateError !== undefined) return 'error'
    if (phase === 'idle') return 'idle'

    if (phase === 'approve') {
      if (approveWriteStatus === 'pending') return 'wallet_confirmation'
      if (approveWriteStatus === 'error') return 'error'
      if (approveReceiptStatus === 'error') return 'error'
      // 'success' here is transient: the effect above immediately advances
      // to phase 'supply' once the queued supply call is sent.
      return 'approval_pending'
    }

    // phase === 'supply'
    if (supplyWriteStatus === 'idle') return 'approval_pending'
    if (supplyWriteStatus === 'pending') return 'wallet_confirmation'
    if (supplyWriteStatus === 'error') return 'error'
    if (supplyReceiptStatus === 'error') return 'error'
    if (supplyReceiptStatus === 'success') return 'success'
    return 'supply_pending'
  }, [simulateError, phase, approveWriteStatus, approveReceiptStatus, supplyWriteStatus, supplyReceiptStatus])

  const errorMessage = useMemo(() => {
    if (simulateError !== undefined) return describeContractError(simulateError)
    if (phase === 'approve') {
      if (approveWriteStatus === 'error') return describeContractError(approveWriteError)
      if (approveReceiptStatus === 'error') return describeContractError(approveReceiptError)
    }
    if (phase === 'supply') {
      if (supplyWriteStatus === 'error') return describeContractError(supplyWriteError)
      if (supplyReceiptStatus === 'error') return describeContractError(supplyReceiptError)
    }
    return undefined
  }, [
    simulateError,
    phase,
    approveWriteStatus,
    approveWriteError,
    approveReceiptStatus,
    approveReceiptError,
    supplyWriteStatus,
    supplyWriteError,
    supplyReceiptStatus,
    supplyReceiptError,
  ])

  function supply({ token, amount, onBehalfOf, allowance }: AaveSupplyParams) {
    // Ignore duplicate submissions while a flow is already active.
    if (phase !== 'idle') return
    setSimulateError(undefined)

    if (needsApproval(allowance, amount)) {
      pendingSupplyRef.current = { token, amount, onBehalfOf }
      setPhase('approve')
      void submitApprove(token, amount, onBehalfOf)
    } else {
      setPhase('supply')
      void submitSupply(token, amount, onBehalfOf)
    }
  }

  function reset() {
    setPhase('idle')
    setSimulateError(undefined)
    pendingSupplyRef.current = null
    resetApproveWrite()
    resetSupplyWrite()
  }

  return { status, errorMessage, approveTxHash, supplyTxHash, supply, reset }
}
