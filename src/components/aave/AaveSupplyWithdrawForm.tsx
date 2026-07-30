import { useState, type FormEvent } from 'react'
import { maxUint256 } from 'viem'
import { useConnection } from 'wagmi'
import { aaveSepoliaReserves } from '../../config/aave'
import { getExplorerTxUrl, stablecoinChainId } from '../../config/tokens'
import { useAaveReserveData } from '../../hooks/useAaveReserveData'
import { useAaveSupply } from '../../hooks/useAaveSupply'
import { useAaveWithdraw } from '../../hooks/useAaveWithdraw'
import { useStablecoinBalances } from '../../hooks/useStablecoinBalances'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import { isWrongNetwork as checkWrongNetwork } from '../../utils/networkGuard'
import { validateAmount } from '../../utils/transferValidation'
import ConnectWalletButton from '../wallet/ConnectWalletButton'
import EmptyState from '../ui/EmptyState'
import { Panel, PanelTitle, PanelMessage } from '../ui/Panel'
import {
  BTN,
  BTN_GHOST,
  BTN_ROW,
  FIELD,
  FIELD_CHECKBOX_LABEL,
  FIELD_ERROR,
  FIELD_INPUT,
  FIELD_LABEL,
  FIELD_LABEL_ROW,
  HINT,
  TRANSACTION_PROGRESS,
  TRANSACTION_PROGRESS_STEP,
  TRANSACTION_PROGRESS_STEP_ACTIVE,
  TRANSACTION_PROGRESS_STEP_COMPLETE,
  TRANSACTION_SUMMARY,
  TRANSACTION_SUMMARY_ROW,
  TRANSACTION_SUMMARY_ROW_STRONG,
  TRANSACTION_SUMMARY_TITLE,
  btnToggleClass,
  cx,
} from '../ui/classNames'

type Mode = 'supply' | 'withdraw'

function AaveSupplyWithdrawForm() {
  const { address, isConnected, chainId } = useConnection()
  const { balances: walletBalances, refetch: refetchWallet } = useStablecoinBalances()
  const { reserves, refetch: refetchAave } = useAaveReserveData()

  const [mode, setMode] = useState<Mode>('supply')
  const [symbol, setSymbol] = useState(aaveSepoliaReserves[0]?.symbol ?? '')
  const [amountInput, setAmountInput] = useState('')
  const [withdrawAll, setWithdrawAll] = useState(false)
  const [submitAttempted, setSubmitAttempted] = useState(false)

  const supplyHook = useAaveSupply({
    onConfirmed: () => {
      refetchWallet()
      refetchAave()
      setAmountInput('')
      setSubmitAttempted(false)
    },
  })
  const withdrawHook = useAaveWithdraw({
    onConfirmed: () => {
      refetchWallet()
      refetchAave()
      setAmountInput('')
      setWithdrawAll(false)
      setSubmitAttempted(false)
    },
  })

  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, stablecoinChainId)

  if (!isConnected) {
    return (
      <EmptyState
        title="Connect to use Aave"
        description="Connect a Sepolia wallet to supply stablecoins or withdraw your Aave position."
        action={<ConnectWalletButton />}
      />
    )
  }

  if (isWrongNetwork) {
    return (
      <Panel>
        <PanelMessage variant="warning">
          Aave staking is only available on Sepolia (chain {stablecoinChainId}). Switch networks to
          continue.
        </PanelMessage>
      </Panel>
    )
  }

  if (aaveSepoliaReserves.length === 0) {
    return (
      <Panel>
        <PanelMessage variant="warning">
          No supported Aave reserves are configured for this app&apos;s tokens on Sepolia.
        </PanelMessage>
      </Panel>
    )
  }

  const reserve = aaveSepoliaReserves.find((candidate) => candidate.symbol === symbol) ?? aaveSepoliaReserves[0]
  const walletEntry = walletBalances.find((entry) => entry.token.address === reserve.underlying.address)
  const reserveEntry = reserves.find((entry) => entry.reserve.symbol === reserve.symbol)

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
  const amountResult = withdrawAll
    ? undefined
    : validateAmount(amountInput, reserve.underlying.decimals, balanceForValidation, reserve.symbol)

  const showAmountError =
    !withdrawAll && (submitAttempted || amountInput.trim() !== '') && amountResult !== undefined && !amountResult.valid

  function handleFieldChange() {
    // A fresh edit after a finished attempt starts a clean slate rather than
    // leaving a stale error or success message next to newly-typed input.
    if (activeHook.status === 'error' || activeHook.status === 'success') {
      activeHook.reset()
    }
  }

  function handleModeChange(nextMode: Mode) {
    if (isBusy) return
    setMode(nextMode)
    setAmountInput('')
    setWithdrawAll(false)
    setSubmitAttempted(false)
    supplyHook.reset()
    withdrawHook.reset()
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitAttempted(true)

    if (!address || isBusy) return

    if (mode === 'supply') {
      if (!amountResult || !amountResult.valid) return
      supplyHook.supply({
        token: reserve.underlying,
        amount: amountResult.amount,
        onBehalfOf: address,
        allowance,
      })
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

  const statusLabel =
    activeHook.status === 'wallet_confirmation'
      ? 'Confirm in wallet…'
      : activeHook.status === 'approval_pending'
        ? 'Approving…'
        : activeHook.status === 'supply_pending'
          ? 'Supplying…'
          : activeHook.status === 'withdraw_pending'
            ? 'Withdrawing…'
            : mode === 'supply'
              ? 'Supply'
              : 'Withdraw'

  return (
    <Panel>
      <PanelTitle>Supply / Withdraw</PanelTitle>

      <div className={BTN_ROW} role="group" aria-label="Action">
        <button
          type="button"
          className={btnToggleClass(mode === 'supply')}
          aria-pressed={mode === 'supply'}
          disabled={isBusy}
          onClick={() => handleModeChange('supply')}
        >
          Supply
        </button>
        <button
          type="button"
          className={btnToggleClass(mode === 'withdraw')}
          aria-pressed={mode === 'withdraw'}
          disabled={isBusy}
          onClick={() => handleModeChange('withdraw')}
        >
          Withdraw
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className={FIELD}>
          <label htmlFor="aave-token" className={FIELD_LABEL}>
            Token
          </label>
          <select
            id="aave-token"
            value={reserve.symbol}
            disabled={isBusy}
            className={FIELD_INPUT}
            onChange={(event) => {
              setSymbol(event.target.value)
              setAmountInput('')
              setWithdrawAll(false)
              handleFieldChange()
            }}
          >
            {aaveSepoliaReserves.map((option) => (
              <option key={option.symbol} value={option.symbol}>
                {option.symbol}
              </option>
            ))}
          </select>
        </div>

        <div className={FIELD}>
          <div className={FIELD_LABEL_ROW}>
            <label htmlFor="aave-amount" className={FIELD_LABEL}>
              Amount
            </label>
            {mode === 'supply' && walletBalance !== undefined && (
              <button
                type="button"
                className={cx(BTN_GHOST, 'min-h-[28px]')}
                disabled={isBusy || walletBalance === 0n}
                onClick={() => {
                  setAmountInput(formatTokenAmount(walletBalance, reserve.underlying.decimals))
                  handleFieldChange()
                }}
              >
                Max
              </button>
            )}
          </div>
          <input
            id="aave-amount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.0"
            value={amountInput}
            disabled={isBusy || (mode === 'withdraw' && withdrawAll)}
            aria-invalid={showAmountError}
            aria-describedby={showAmountError ? 'aave-amount-error' : undefined}
            className={FIELD_INPUT}
            onChange={(event) => {
              setAmountInput(event.target.value)
              handleFieldChange()
            }}
          />
          {showAmountError && amountResult && !amountResult.valid && (
            <p id="aave-amount-error" className={FIELD_ERROR}>
              {amountResult.error}
            </p>
          )}
          <div className="flex items-center justify-between gap-3 text-text text-[11px]">
            <span>{mode === 'supply' ? 'Wallet balance' : 'Supplied balance'}</span>
            <span className="text-text-h font-mono">
              {balanceForValidation === undefined
                ? 'Loading…'
                : `${formatTokenAmount(balanceForValidation, reserve.underlying.decimals)} ${reserve.symbol}`}
            </span>
          </div>
        </div>

        {mode === 'withdraw' && (
          <div className={FIELD}>
            <label htmlFor="aave-withdraw-all" className={FIELD_CHECKBOX_LABEL}>
              <input
                id="aave-withdraw-all"
                type="checkbox"
                checked={withdrawAll}
                disabled={isBusy || aTokenBalance === undefined || aTokenBalance <= 0n}
                onChange={(event) => {
                  setWithdrawAll(event.target.checked)
                  handleFieldChange()
                }}
              />
              Withdraw all (principal + accrued interest)
            </label>
          </div>
        )}

        {mode === 'supply' && (
          <div className={TRANSACTION_PROGRESS} aria-label="Supply progress">
            <div
              className={cx(
                TRANSACTION_PROGRESS_STEP,
                supplyHook.status === 'approval_pending' ||
                  (supplyHook.status === 'wallet_confirmation' && supplyHook.approveTxHash === undefined)
                  ? TRANSACTION_PROGRESS_STEP_ACTIVE
                  : supplyHook.status === 'supply_pending' || supplyHook.status === 'success'
                    ? TRANSACTION_PROGRESS_STEP_COMPLETE
                    : '',
              )}
            >
              1. Approve Aave
            </div>
            <div
              className={cx(
                TRANSACTION_PROGRESS_STEP,
                supplyHook.status === 'supply_pending' ||
                  (supplyHook.status === 'wallet_confirmation' && supplyHook.approveTxHash !== undefined)
                  ? TRANSACTION_PROGRESS_STEP_ACTIVE
                  : supplyHook.status === 'success'
                    ? TRANSACTION_PROGRESS_STEP_COMPLETE
                    : '',
              )}
            >
              2. Supply asset
            </div>
          </div>
        )}

        {amountResult?.valid && !withdrawAll && (
          <div className={TRANSACTION_SUMMARY}>
            <p className={TRANSACTION_SUMMARY_TITLE}>{mode === 'supply' ? 'Supply summary' : 'Withdrawal summary'}</p>
            <div className={TRANSACTION_SUMMARY_ROW}>
              <span>{mode === 'supply' ? 'Supply' : 'Withdraw'}</span>
              <strong className={TRANSACTION_SUMMARY_ROW_STRONG}>{`${formatTokenAmount(amountResult.amount, reserve.underlying.decimals)} ${reserve.symbol}`}</strong>
            </div>
            {mode === 'supply' && (
              <div className={TRANSACTION_SUMMARY_ROW}>
                <span>Allowance</span>
                <strong className={TRANSACTION_SUMMARY_ROW_STRONG}>{allowance !== undefined && allowance >= amountResult.amount ? 'Already approved' : 'Approval required'}</strong>
              </div>
            )}
          </div>
        )}

        <button type="submit" className={BTN} disabled={isBusy}>
          {statusLabel}
        </button>
      </form>

      {mode === 'withdraw' && (
        <p className={HINT}>
          Withdrawing includes your accrued yield: the aToken balance represents your supplied
          principal plus interest earned so far.
        </p>
      )}

      {activeHook.status === 'error' && activeHook.errorMessage && (
        <PanelMessage variant="error" role="alert">
          {activeHook.errorMessage}
        </PanelMessage>
      )}

      {activeHook.status === 'success' && (
        <PanelMessage variant="success" role="status">
          {mode === 'supply' ? 'Supply confirmed.' : 'Withdrawal confirmed.'}{' '}
          {mode === 'supply' && supplyHook.supplyTxHash && (
            <a
              href={getExplorerTxUrl(supplyHook.supplyTxHash)}
              target="_blank"
              rel="noreferrer"
              aria-label="View Aave supply transaction on Sepolia Etherscan (opens in a new tab)"
            >
              View on Etherscan
            </a>
          )}
          {mode === 'withdraw' && withdrawHook.txHash && (
            <a
              href={getExplorerTxUrl(withdrawHook.txHash)}
              target="_blank"
              rel="noreferrer"
              aria-label="View Aave withdrawal transaction on Sepolia Etherscan (opens in a new tab)"
            >
              View on Etherscan
            </a>
          )}
        </PanelMessage>
      )}
    </Panel>
  )
}

export default AaveSupplyWithdrawForm
