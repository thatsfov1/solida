import { useEffect, useMemo, useRef, useState } from 'react'
import type { Address, Hash } from 'viem'
import { useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { aavePoolAddress } from '../config/aave'
import { aavePoolSupplyAbi } from '../config/aaveAbi'
import { erc20ApproveAbi } from '../config/erc20Abi'
import { stablecoinChainId, type StablecoinConfig } from '../config/tokens'
import { needsApproval } from '../utils/aaveApproval'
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
}

export interface UseAaveSupplyResult {
  status: AaveSupplyStatus
  errorMessage: string | undefined
  approveTxHash: Hash | undefined
  supplyTxHash: Hash | undefined
  supply: (params: AaveSupplyParams) => void
  reset: () => void
}

// Supplying to Aave is a one- or two-transaction flow: an optional ERC-20
// `approve` (skipped when the current allowance already covers the amount),
// followed by the Aave Pool `supply` call. `phase` tracks which leg is
// active; it's the source of truth the derived `status` is built from.
export function useAaveSupply(options: UseAaveSupplyOptions = {}): UseAaveSupplyResult {
  const { onConfirmed } = options
  const onConfirmedRef = useRef(onConfirmed)
  useEffect(() => {
    onConfirmedRef.current = onConfirmed
  })

  const [phase, setPhase] = useState<'idle' | 'approve' | 'supply'>('idle')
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

  // Once the approval transaction confirms, fire the queued supply call.
  useEffect(() => {
    if (phase === 'approve' && approveReceiptStatus === 'success' && pendingSupplyRef.current) {
      const { token, amount, onBehalfOf } = pendingSupplyRef.current
      pendingSupplyRef.current = null
      setPhase('supply')
      writeSupply({
        address: aavePoolAddress,
        abi: aavePoolSupplyAbi,
        functionName: 'supply',
        args: [token.address, amount, onBehalfOf, 0],
        chainId: stablecoinChainId,
      })
    }
  }, [phase, approveReceiptStatus, writeSupply])

  useEffect(() => {
    if (supplyTxHash !== undefined && supplyReceiptStatus === 'success') {
      onConfirmedRef.current?.()
    }
  }, [supplyTxHash, supplyReceiptStatus])

  const status: AaveSupplyStatus = useMemo(() => {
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
  }, [phase, approveWriteStatus, approveReceiptStatus, supplyWriteStatus, supplyReceiptStatus])

  const errorMessage = useMemo(() => {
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

    if (needsApproval(allowance, amount)) {
      pendingSupplyRef.current = { token, amount, onBehalfOf }
      setPhase('approve')
      writeApprove({
        address: token.address,
        abi: erc20ApproveAbi,
        functionName: 'approve',
        args: [aavePoolAddress, amount],
        chainId: stablecoinChainId,
      })
    } else {
      setPhase('supply')
      writeSupply({
        address: aavePoolAddress,
        abi: aavePoolSupplyAbi,
        functionName: 'supply',
        args: [token.address, amount, onBehalfOf, 0],
        chainId: stablecoinChainId,
      })
    }
  }

  function reset() {
    setPhase('idle')
    pendingSupplyRef.current = null
    resetApproveWrite()
    resetSupplyWrite()
  }

  return { status, errorMessage, approveTxHash, supplyTxHash, supply, reset }
}
