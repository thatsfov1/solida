import type { AmountValidationResult } from './transferValidation'
import type { ResolvedRecipient } from './recipientResolution'

// Whether a submit button should be disabled. Empty fields deliberately do NOT
// disable it: clicking Send/Supply on an untouched form is what surfaces the
// "... is required." messages. Only a non-empty, invalid (or still-resolving)
// value blocks the button. handleSubmit keeps its own logical guard as a
// second line of defence.

export interface TransferSubmitGuardInput {
  isBusy: boolean
  recipientInput: string
  amountInput: string
  recipientOutcome: ResolvedRecipient
  recipientErrorMessage: string | undefined
  amountResult: AmountValidationResult
}

export function isTransferSubmitDisabled({
  isBusy,
  recipientInput,
  amountInput,
  recipientOutcome,
  recipientErrorMessage,
  amountResult,
}: TransferSubmitGuardInput): boolean {
  if (isBusy) return true

  if (recipientInput.trim() !== '') {
    if (recipientOutcome.status === 'resolving') return true
    if (recipientErrorMessage !== undefined) return true
  }

  if (amountInput.trim() !== '' && !amountResult.valid) return true

  return false
}

export interface AaveSubmitGuardInput {
  isBusy: boolean
  mode: 'supply' | 'withdraw'
  withdrawAll: boolean
  amountInput: string
  // undefined when there is no amount validation (no reserve, or "Withdraw all").
  amountResult: AmountValidationResult | undefined
  aTokenBalance: bigint | undefined
}

export function isAaveSubmitDisabled({
  isBusy,
  mode,
  withdrawAll,
  amountInput,
  amountResult,
  aTokenBalance,
}: AaveSubmitGuardInput): boolean {
  if (isBusy) return true

  if (mode === 'withdraw' && withdrawAll) {
    return aTokenBalance === undefined || aTokenBalance <= 0n
  }

  return amountInput.trim() !== '' && amountResult !== undefined && !amountResult.valid
}
