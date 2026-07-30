import type { AaveSupplyStatus } from '../hooks/useAaveSupply'
import type { AaveWithdrawStatus } from '../hooks/useAaveWithdraw'

export type AaveFlowStepState = 'pending' | 'active' | 'complete' | 'error'

export interface AaveFlowStep {
  id: string
  label: string
  state: AaveFlowStepState
}

export interface ComputeSupplyFlowStepsInput {
  isAmountChosen: boolean
  needsApproval: boolean
  supplyStatus: AaveSupplyStatus
  hasApproveTxHash: boolean
  hasSupplyTxHash: boolean
}

// Derives the 4-step supply lifecycle from useAaveSupply's own status plus
// the form's current validity - a pure presentation mapping, not a second
// state machine. Approval is a single step whether it's a wallet-confirm or
// an on-chain-pending wait; the supply call gets that same split across
// steps 3 ("Confirm supply in wallet") and 4 ("Confirmed on Sepolia").
export function computeSupplyFlowSteps({
  isAmountChosen,
  needsApproval,
  supplyStatus,
  hasApproveTxHash,
  hasSupplyTxHash,
}: ComputeSupplyFlowStepsInput): AaveFlowStep[] {
  const approveLabel = needsApproval ? 'Approve Aave Pool' : 'Already approved'

  if (supplyStatus === 'success') {
    return [
      { id: 'asset', label: 'Choose asset and amount', state: 'complete' },
      { id: 'approve', label: approveLabel, state: 'complete' },
      { id: 'supply', label: 'Confirm supply in wallet', state: 'complete' },
      { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'complete' },
    ]
  }

  if (supplyStatus === 'error') {
    // No approve hash yet: the failure happened at or before the approval
    // step (wallet rejection or a failed/reverted approval receipt).
    if (needsApproval && !hasApproveTxHash) {
      return [
        { id: 'asset', label: 'Choose asset and amount', state: 'complete' },
        { id: 'approve', label: approveLabel, state: 'error' },
        { id: 'supply', label: 'Confirm supply in wallet', state: 'pending' },
        { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'pending' },
      ]
    }
    // Approval is done (or wasn't needed): the failure is on the supply leg.
    // A supply hash means the wallet accepted it and it reverted on-chain;
    // no hash means the wallet prompt itself was rejected.
    return [
      { id: 'asset', label: 'Choose asset and amount', state: 'complete' },
      { id: 'approve', label: approveLabel, state: 'complete' },
      { id: 'supply', label: 'Confirm supply in wallet', state: hasSupplyTxHash ? 'complete' : 'error' },
      { id: 'confirmed', label: 'Confirmed on Sepolia', state: hasSupplyTxHash ? 'error' : 'pending' },
    ]
  }

  if (supplyStatus === 'approval_pending') {
    return [
      { id: 'asset', label: 'Choose asset and amount', state: 'complete' },
      { id: 'approve', label: approveLabel, state: 'active' },
      { id: 'supply', label: 'Confirm supply in wallet', state: 'pending' },
      { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'pending' },
    ]
  }

  if (supplyStatus === 'wallet_confirmation') {
    // Two-tx flow: the wallet prompt open right now is for the approval,
    // unless an approve hash already exists (then it's the supply prompt).
    if (needsApproval && !hasApproveTxHash) {
      return [
        { id: 'asset', label: 'Choose asset and amount', state: 'complete' },
        { id: 'approve', label: approveLabel, state: 'active' },
        { id: 'supply', label: 'Confirm supply in wallet', state: 'pending' },
        { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'pending' },
      ]
    }
    return [
      { id: 'asset', label: 'Choose asset and amount', state: 'complete' },
      { id: 'approve', label: approveLabel, state: 'complete' },
      { id: 'supply', label: 'Confirm supply in wallet', state: 'active' },
      { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'pending' },
    ]
  }

  if (supplyStatus === 'supply_pending') {
    return [
      { id: 'asset', label: 'Choose asset and amount', state: 'complete' },
      { id: 'approve', label: approveLabel, state: 'complete' },
      { id: 'supply', label: 'Confirm supply in wallet', state: 'complete' },
      { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'active' },
    ]
  }

  // idle: nothing submitted yet - reflect the form's current readiness.
  const assetState: AaveFlowStepState = isAmountChosen ? 'complete' : 'active'
  const approveState: AaveFlowStepState = !isAmountChosen ? 'pending' : needsApproval ? 'active' : 'complete'
  const supplyState: AaveFlowStepState = isAmountChosen && !needsApproval ? 'active' : 'pending'

  return [
    { id: 'asset', label: 'Choose asset and amount', state: assetState },
    { id: 'approve', label: approveLabel, state: approveState },
    { id: 'supply', label: 'Confirm supply in wallet', state: supplyState },
    { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'pending' },
  ]
}

export interface ComputeWithdrawFlowStepsInput {
  isAmountChosen: boolean
  withdrawStatus: AaveWithdrawStatus
  hasTxHash: boolean
}

// Derives the 3-step withdraw lifecycle from useAaveWithdraw's own status -
// same pure-mapping approach as computeSupplyFlowSteps.
export function computeWithdrawFlowSteps({
  isAmountChosen,
  withdrawStatus,
  hasTxHash,
}: ComputeWithdrawFlowStepsInput): AaveFlowStep[] {
  if (withdrawStatus === 'success') {
    return [
      { id: 'asset', label: 'Choose supplied asset', state: 'complete' },
      { id: 'wallet', label: 'Confirm withdrawal in wallet', state: 'complete' },
      { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'complete' },
    ]
  }

  if (withdrawStatus === 'error') {
    return [
      { id: 'asset', label: 'Choose supplied asset', state: 'complete' },
      { id: 'wallet', label: 'Confirm withdrawal in wallet', state: hasTxHash ? 'complete' : 'error' },
      { id: 'confirmed', label: 'Confirmed on Sepolia', state: hasTxHash ? 'error' : 'pending' },
    ]
  }

  if (withdrawStatus === 'withdraw_pending') {
    return [
      { id: 'asset', label: 'Choose supplied asset', state: 'complete' },
      { id: 'wallet', label: 'Confirm withdrawal in wallet', state: 'complete' },
      { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'active' },
    ]
  }

  if (withdrawStatus === 'wallet_confirmation') {
    return [
      { id: 'asset', label: 'Choose supplied asset', state: 'complete' },
      { id: 'wallet', label: 'Confirm withdrawal in wallet', state: 'active' },
      { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'pending' },
    ]
  }

  // idle
  return [
    { id: 'asset', label: 'Choose supplied asset', state: isAmountChosen ? 'complete' : 'active' },
    { id: 'wallet', label: 'Confirm withdrawal in wallet', state: isAmountChosen ? 'active' : 'pending' },
    { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'pending' },
  ]
}
