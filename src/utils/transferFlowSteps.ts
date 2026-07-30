import type { TransferStatus } from '../hooks/useStablecoinTransfer'

export type TransferFlowStepId = 'recipient' | 'amount' | 'wallet' | 'confirmed'
export type TransferFlowStepState = 'pending' | 'active' | 'complete' | 'error'

export interface TransferFlowStep {
  id: TransferFlowStepId
  label: string
  state: TransferFlowStepState
}

export interface TransferFlowStepsInput {
  // recipientOutcome.status === 'resolved' && result.valid
  isRecipientResolved: boolean
  // recipientOutcome.status === 'resolving'
  isRecipientResolving: boolean
  isAmountValid: boolean
  transferStatus: TransferStatus
  // Whether a tx hash exists yet - distinguishes a wallet-level rejection
  // (no hash) from an on-chain revert (hash exists, receipt failed).
  hasTxHash: boolean
}

// Derives the 4-step transfer lifecycle display from state the form already
// computes (recipient resolution, amount validation, useStablecoinTransfer's
// own status) - this is a pure presentation mapping, not a second state
// machine: it never decides anything about validity or submission itself.
export function computeTransferFlowSteps({
  isRecipientResolved,
  isRecipientResolving,
  isAmountValid,
  transferStatus,
  hasTxHash,
}: TransferFlowStepsInput): TransferFlowStep[] {
  if (transferStatus === 'success') {
    return [
      { id: 'recipient', label: 'Enter recipient', state: 'complete' },
      { id: 'amount', label: 'Review amount', state: 'complete' },
      { id: 'wallet', label: 'Confirm in wallet', state: 'complete' },
      { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'complete' },
    ]
  }

  if (transferStatus === 'error') {
    return [
      { id: 'recipient', label: 'Enter recipient', state: 'complete' },
      { id: 'amount', label: 'Review amount', state: 'complete' },
      { id: 'wallet', label: 'Confirm in wallet', state: hasTxHash ? 'complete' : 'error' },
      { id: 'confirmed', label: 'Confirmed on Sepolia', state: hasTxHash ? 'error' : 'pending' },
    ]
  }

  if (transferStatus === 'pending') {
    return [
      { id: 'recipient', label: 'Enter recipient', state: 'complete' },
      { id: 'amount', label: 'Review amount', state: 'complete' },
      { id: 'wallet', label: 'Confirm in wallet', state: 'complete' },
      { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'active' },
    ]
  }

  if (transferStatus === 'wallet_confirmation') {
    return [
      { id: 'recipient', label: 'Enter recipient', state: 'complete' },
      { id: 'amount', label: 'Review amount', state: 'complete' },
      { id: 'wallet', label: 'Confirm in wallet', state: 'active' },
      { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'pending' },
    ]
  }

  // idle: nothing submitted yet - reflect the form's current validity.
  const recipientState: TransferFlowStepState = isRecipientResolved ? 'complete' : 'active'
  const amountState: TransferFlowStepState = !isRecipientResolved ? 'pending' : isAmountValid ? 'complete' : 'active'
  const walletState: TransferFlowStepState = isRecipientResolved && isAmountValid ? 'active' : 'pending'

  return [
    {
      id: 'recipient',
      label: isRecipientResolving ? 'Verifying recipient…' : 'Enter recipient',
      state: recipientState,
    },
    { id: 'amount', label: 'Review amount', state: amountState },
    { id: 'wallet', label: 'Confirm in wallet', state: walletState },
    { id: 'confirmed', label: 'Confirmed on Sepolia', state: 'pending' },
  ]
}
