import { useState, type FormEvent } from 'react'
import type { Hash } from 'viem'
import { useConnection } from 'wagmi'
import { sepoliaStablecoins, type StablecoinConfig } from '../config/tokens'
import { formatTokenAmount } from '../utils/formatTokenAmount'
import { resolveRecipient, type ResolvedRecipient } from '../utils/recipientResolution'
import { isTransferSubmitDisabled } from '../utils/submitGuard'
import { validateAmount, type AmountValidationResult, type RecipientValidationResult } from '../utils/transferValidation'
import { useStablecoinBalances } from './useStablecoinBalances'
import { useStablecoinTransfer, type TransferStatus } from './useStablecoinTransfer'
import { useUsernameResolution } from './useUsernameResolution'

export interface UseTransferFormStateResult {
  token: StablecoinConfig
  symbol: string
  setSymbol: (symbol: string) => void
  tokenBalance: bigint | undefined
  recipientInput: string
  setRecipientInput: (value: string) => void
  amountInput: string
  setAmountInput: (value: string) => void
  handleMax: () => void
  isBusy: boolean
  recipientOutcome: ResolvedRecipient
  recipientResult: RecipientValidationResult | undefined
  normalizedUsername: string | undefined
  isRecipientResolving: boolean
  amountResult: AmountValidationResult
  showRecipientError: boolean
  recipientErrorMessage: string | undefined
  showAmountError: boolean
  isSubmitDisabled: boolean
  handleSubmit: (event: FormEvent) => void
  status: TransferStatus
  errorMessage: string | undefined
  txHash: Hash | undefined
}

// Composes the transfer form's existing hooks (balances, transfer tx,
// username resolution) plus its own local input state into one view model -
// so both the form (left) and the transfer-flow companion (right) can render
// from the exact same, single state machine instead of each deriving it
// independently. Mirrors useDashboardData's role for the Dashboard page.
export function useTransferFormState(): UseTransferFormStateResult {
  const { address } = useConnection()
  const { balances, refetch: refetchBalances } = useStablecoinBalances()

  const [symbol, setSymbolState] = useState(sepoliaStablecoins[0].symbol)
  const [recipientInput, setRecipientInputState] = useState('')
  const [amountInput, setAmountInputState] = useState('')
  const [submitAttempted, setSubmitAttempted] = useState(false)

  const { status, errorMessage, txHash, transfer, reset } = useStablecoinTransfer({
    onConfirmed: () => {
      refetchBalances()
      setRecipientInputState('')
      setAmountInputState('')
      setSubmitAttempted(false)
    },
  })

  const token = sepoliaStablecoins.find((candidate) => candidate.symbol === symbol) ?? sepoliaStablecoins[0]
  const tokenBalance = balances.find((entry) => entry.token.address === token.address)?.balance

  const isBusy = status === 'wallet_confirmation' || status === 'pending'

  const usernameResolution = useUsernameResolution(recipientInput)
  const recipientOutcome = resolveRecipient(recipientInput, usernameResolution, address)
  const recipientResult = recipientOutcome.status === 'resolved' ? recipientOutcome.result : undefined
  const amountResult = validateAmount(amountInput, token.decimals, tokenBalance, token.symbol)

  const recipientErrorMessage =
    recipientOutcome.status === 'invalid_username' ||
    recipientOutcome.status === 'registry_unavailable' ||
    recipientOutcome.status === 'not_found'
      ? recipientOutcome.error
      : recipientResult && !recipientResult.valid
        ? recipientResult.error
        : undefined
  const showRecipientError = (submitAttempted || recipientInput.trim() !== '') && recipientErrorMessage !== undefined
  const showAmountError = (submitAttempted || amountInput.trim() !== '') && !amountResult.valid
  const isSubmitDisabled = isTransferSubmitDisabled({
    isBusy,
    recipientInput,
    amountInput,
    recipientOutcome,
    recipientErrorMessage,
    amountResult,
  })

  function handleFieldChange() {
    // A fresh edit after a finished attempt starts a clean slate rather than
    // leaving a stale error or success message next to newly-typed input.
    if (status === 'error' || status === 'success') reset()
  }

  function setSymbol(next: string) {
    setSymbolState(next)
    handleFieldChange()
  }

  function setRecipientInput(value: string) {
    setRecipientInputState(value)
    handleFieldChange()
  }

  function setAmountInput(value: string) {
    setAmountInputState(value)
    handleFieldChange()
  }

  function handleMax() {
    if (tokenBalance === undefined) return
    setAmountInput(formatTokenAmount(tokenBalance, token.decimals))
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitAttempted(true)

    if (isBusy) return
    if (!recipientResult || !recipientResult.valid || !amountResult.valid) return

    transfer({ token, recipient: recipientResult.address, amount: amountResult.amount })
  }

  return {
    token,
    symbol,
    setSymbol,
    tokenBalance,
    recipientInput,
    setRecipientInput,
    amountInput,
    setAmountInput,
    handleMax,
    isBusy,
    recipientOutcome,
    recipientResult,
    normalizedUsername: usernameResolution.normalizedUsername,
    isRecipientResolving: recipientOutcome.status === 'resolving',
    amountResult,
    showRecipientError,
    recipientErrorMessage,
    showAmountError,
    isSubmitDisabled,
    handleSubmit,
    status,
    errorMessage,
    txHash,
  }
}
