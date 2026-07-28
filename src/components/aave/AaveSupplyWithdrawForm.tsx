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
import '../ui/Panel.css'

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
      <section className="panel">
        <p className="panel-message panel-message--warning">
          Aave staking is only available on Sepolia (chain {stablecoinChainId}). Switch networks to
          continue.
        </p>
      </section>
    )
  }

  if (aaveSepoliaReserves.length === 0) {
    return (
      <section className="panel">
        <p className="panel-message panel-message--warning">
          No supported Aave reserves are configured for this app&apos;s tokens on Sepolia.
        </p>
      </section>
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
    <section className="panel">
      <h2 className="panel-title">Supply / Withdraw</h2>

      <div className="btn-row" role="group" aria-label="Action">
        <button
          type="button"
          className={mode === 'supply' ? 'btn--toggle is-active' : 'btn--toggle'}
          aria-pressed={mode === 'supply'}
          disabled={isBusy}
          onClick={() => handleModeChange('supply')}
        >
          Supply
        </button>
        <button
          type="button"
          className={mode === 'withdraw' ? 'btn--toggle is-active' : 'btn--toggle'}
          aria-pressed={mode === 'withdraw'}
          disabled={isBusy}
          onClick={() => handleModeChange('withdraw')}
        >
          Withdraw
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="aave-token">Token</label>
          <select
            id="aave-token"
            value={reserve.symbol}
            disabled={isBusy}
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

        <div className="field">
          <div className="field-label-row">
            <label htmlFor="aave-amount">Amount</label>
            {mode === 'supply' && walletBalance !== undefined && (
              <button
                type="button"
                className="btn--ghost"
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
            onChange={(event) => {
              setAmountInput(event.target.value)
              handleFieldChange()
            }}
          />
          {showAmountError && amountResult && !amountResult.valid && (
            <p id="aave-amount-error" className="field-error">
              {amountResult.error}
            </p>
          )}
          <div className="field-balance">
            <span>{mode === 'supply' ? 'Wallet balance' : 'Supplied balance'}</span>
            <span className="field-balance-value">
              {balanceForValidation === undefined
                ? 'Loading…'
                : `${formatTokenAmount(balanceForValidation, reserve.underlying.decimals)} ${reserve.symbol}`}
            </span>
          </div>
        </div>

        {mode === 'withdraw' && (
          <div className="field field--checkbox">
            <label htmlFor="aave-withdraw-all">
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
          <div className="transaction-progress" aria-label="Supply progress">
            <div
              className={`transaction-progress-step ${
                supplyHook.status === 'approval_pending' ||
                (supplyHook.status === 'wallet_confirmation' && supplyHook.approveTxHash === undefined)
                  ? 'is-active'
                  : supplyHook.status === 'supply_pending' || supplyHook.status === 'success'
                    ? 'is-complete'
                    : ''
              }`}
            >
              1. Approve Aave
            </div>
            <div
              className={`transaction-progress-step ${
                supplyHook.status === 'supply_pending' ||
                (supplyHook.status === 'wallet_confirmation' && supplyHook.approveTxHash !== undefined)
                  ? 'is-active'
                  : supplyHook.status === 'success'
                    ? 'is-complete'
                    : ''
              }`}
            >
              2. Supply asset
            </div>
          </div>
        )}

        {amountResult?.valid && !withdrawAll && (
          <div className="transaction-summary">
            <p className="transaction-summary-title">{mode === 'supply' ? 'Supply summary' : 'Withdrawal summary'}</p>
            <div className="transaction-summary-row">
              <span>{mode === 'supply' ? 'Supply' : 'Withdraw'}</span>
              <strong>{`${formatTokenAmount(amountResult.amount, reserve.underlying.decimals)} ${reserve.symbol}`}</strong>
            </div>
            {mode === 'supply' && (
              <div className="transaction-summary-row">
                <span>Allowance</span>
                <strong>{allowance !== undefined && allowance >= amountResult.amount ? 'Already approved' : 'Approval required'}</strong>
              </div>
            )}
          </div>
        )}

        <button type="submit" className="btn" disabled={isBusy}>
          {statusLabel}
        </button>
      </form>

      {mode === 'withdraw' && (
        <p className="hint">
          Withdrawing includes your accrued yield: the aToken balance represents your supplied
          principal plus interest earned so far.
        </p>
      )}

      {activeHook.status === 'error' && activeHook.errorMessage && (
        <p className="panel-message panel-message--error" role="alert">
          {activeHook.errorMessage}
        </p>
      )}

      {activeHook.status === 'success' && (
        <p className="panel-message panel-message--success" role="status">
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
        </p>
      )}
    </section>
  )
}

export default AaveSupplyWithdrawForm
