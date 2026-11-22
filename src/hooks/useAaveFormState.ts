import { useState, type FormEvent } from 'react'
import { maxUint256 } from 'viem'
import { useConnection } from 'wagmi'
import { aaveSepoliaReserves, type AaveReserveConfig } from '../config/aave'
import { toAmountInputValue } from '../utils/toAmountInputValue'
import { needsApproval as checkNeedsApproval } from '../utils/aaveApproval'
import { isAaveSubmitDisabled } from '../utils/submitGuard'
import { validateAmount, type AmountValidationResult } from '../utils/transferValidation'
import { useAaveReserveData } from './useAaveReserveData'
import { useAaveSupply, type UseAaveSupplyResult } from './useAaveSupply'
import { useAaveWithdraw, type UseAaveWithdrawResult } from './useAaveWithdraw'
import { useStablecoinBalances } from './useStablecoinBalances'

export type AaveFormMode = 'supply' | 'withdraw'

export interface UseAaveFormStateResult {
  hasReserves: boolean
  mode: AaveFormMode
  setMode: (mode: AaveFormMode) => void
  reserve: AaveReserveConfig | undefined
  symbol: string
  setSymbol: (symbol: string) => void
  walletBalance: bigint | undefined
  aTokenBalance: bigint | undefined
  balanceForValidation: bigint | undefined
  amountInput: string
  setAmountInput: (value: string) => void
  handleMax: () => void
  withdrawAll: boolean
  setWithdrawAll: (checked: boolean) => void
  amountResult: AmountValidationResult | undefined
  showAmountError: boolean
  needsApproval: boolean
  isBusy: boolean
  isSubmitDisabled: boolean
  handleSubmit: (event: FormEvent) => void
  supplyHook: UseAaveSupplyResult
  withdrawHook: UseAaveWithdrawResult
}

// Composes the existing Aave supply/withdraw hooks (balances, allowance,
// supply, withdraw) plus the form's own local input state into one view
// model, shared by the Supply/Withdraw form and the transaction-flow
// companion - mirrors useTransferFormState's role for the Transfer page.
export function useAaveFormState(): UseAaveFormStateResult {
  const { address } = useConnection()
  const { balances: walletBalances, refetch: refetchWallet } = useStablecoinBalances()
  const { reserves, refetch: refetchAave } = useAaveReserveData()

  const [mode, setModeState] = useState<AaveFormMode>('supply')
  const [symbol, setSymbolState] = useState(aaveSepoliaReserves[0]?.symbol ?? '')
  const [amountInput, setAmountInputState] = useState('')
  const [withdrawAll, setWithdrawAllState] = useState(false)
  const [submitAttempted, setSubmitAttempted] = useState(false)

  const supplyHook = useAaveSupply({
    onApproved: () => {
      refetchAave()
    },
    onConfirmed: () => {
      refetchWallet()
      refetchAave()
      setAmountInputState('')
      setSubmitAttempted(false)
    },
  })
  const withdrawHook = useAaveWithdraw({
    onConfirmed: () => {
      refetchWallet()
      refetchAave()
      setAmountInputState('')
      setWithdrawAllState(false)
      setSubmitAttempted(false)
    },
  })

  const hasReserves = aaveSepoliaReserves.length > 0
  const reserve = aaveSepoliaReserves.find((candidate) => candidate.symbol === symbol) ?? aaveSepoliaReserves[0]

  const walletEntry = reserve ? walletBalances.find((entry) => entry.token.address === reserve.underlying.address) : undefined
  const reserveEntry = reserve ? reserves.find((entry) => entry.reserve.symbol === reserve.symbol) : undefined

  const walletBalance = walletEntry?.balance
  const aTokenBalance = reserveEntry?.aTokenBalance
  const allowance = reserveEntry?.allowance

  const activeHook = mode === 'supply' ? supplyHook : withdrawHook
  const isBusy =
    activeHook.status === 'wallet_confirmation' ||
    activeHook.status === 'approval_pending' ||
    activeHook.status === 'supply_pending' ||
    activeHook.status === 'withdraw_pending'

  const balanceForValidation = mode === 'supply' ? walletBalance : aTokenBalance
  const amountResult =
    !reserve || withdrawAll
      ? undefined
      : validateAmount(amountInput, reserve.underlying.decimals, balanceForValidation, reserve.symbol)

  const showAmountError =
    !withdrawAll && (submitAttempted || amountInput.trim() !== '') && amountResult !== undefined && !amountResult.valid

  const needsApproval = mode === 'supply' && amountResult?.valid ? checkNeedsApproval(allowance, amountResult.amount) : false

  const isSubmitDisabled = isAaveSubmitDisabled({
    isBusy,
    mode,
    withdrawAll,
    amountInput,
    amountResult,
    aTokenBalance,
  })

  function handleFieldChange() {
    // A fresh edit after a finished attempt starts a clean slate rather than
    // leaving a stale error or success message next to newly-typed input.
    if (activeHook.status === 'error' || activeHook.status === 'success') activeHook.reset()
  }

  function setMode(nextMode: AaveFormMode) {
    if (isBusy) return
    setModeState(nextMode)
    setAmountInputState('')
    setWithdrawAllState(false)
    setSubmitAttempted(false)
    supplyHook.reset()
    withdrawHook.reset()
  }

  function setSymbol(nextSymbol: string) {
    setSymbolState(nextSymbol)
    setAmountInputState('')
    setWithdrawAllState(false)
    handleFieldChange()
  }

  function setAmountInput(value: string) {
    setAmountInputState(value)
    handleFieldChange()
  }

  function setWithdrawAll(checked: boolean) {
    setWithdrawAllState(checked)
    handleFieldChange()
  }

  function handleMax() {
    if (walletBalance === undefined || !reserve) return
    setAmountInput(toAmountInputValue(walletBalance, reserve.underlying.decimals))
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitAttempted(true)

    if (!address || isBusy || !reserve) return

    if (mode === 'supply') {
      if (!amountResult || !amountResult.valid) return
      supplyHook.supply({ token: reserve.underlying, amount: amountResult.amount, onBehalfOf: address, allowance })
      return
    }

    if (withdrawAll) {
      if (aTokenBalance === undefined || aTokenBalance <= 0n) return
      withdrawHook.withdraw({ token: reserve.underlying, amount: maxUint256, to: address })
      return
    }

    if (!amountResult || !amountResult.valid) return
    withdrawHook.withdraw({ token: reserve.underlying, amount: amountResult.amount, to: address })
  }

  return {
    hasReserves,
    mode,
    setMode,
    reserve,
    symbol,
    setSymbol,
    walletBalance,
    aTokenBalance,
    balanceForValidation,
    amountInput,
    setAmountInput,
    handleMax,
    withdrawAll,
    setWithdrawAll,
    amountResult,
    showAmountError,
    needsApproval,
    isBusy,
    isSubmitDisabled,
    handleSubmit,
    supplyHook,
    withdrawHook,
  }
}
