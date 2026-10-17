import { aaveSepoliaReserves } from '../../config/aave'
import { getExplorerTxUrl } from '../../config/tokens'
import type { UseAaveFormStateResult } from '../../hooks/useAaveFormState'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import { Panel, PanelMessage } from '../ui/Panel'
import {
  AMOUNT_INPUT,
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
  TRANSACTION_SUMMARY,
  TRANSACTION_SUMMARY_ROW,
  TRANSACTION_SUMMARY_ROW_STRONG,
  TRANSACTION_SUMMARY_TITLE,
  btnToggleClass,
  cx,
} from '../ui/classNames'

const MODE_EXPLANATION = {
  supply: 'Supply moves the selected stablecoin from your wallet to Aave.',
  withdraw: 'Withdraw returns the underlying stablecoin from Aave to your wallet.',
} as const

// Assumes the caller (StakingPage) already confirmed the wallet is connected
// on Sepolia. Purely presentational: all state and business logic live in
// useAaveFormState, shared with the transaction-flow companion.
function AaveSupplyWithdrawForm(props: UseAaveFormStateResult) {
  const {
    hasReserves,
    mode,
    setMode,
    reserve,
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
  } = props

  if (!hasReserves || !reserve) {
    return (
      <Panel wide>
        <PanelMessage variant="warning">
          No supported Aave reserves are configured for this app&apos;s tokens on Sepolia.
        </PanelMessage>
      </Panel>
    )
  }

  const activeHook = mode === 'supply' ? supplyHook : withdrawHook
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
    <Panel wide>
      <div className={BTN_ROW} role="group" aria-label="Supply or withdraw">
        <button
          type="button"
          className={btnToggleClass(mode === 'supply')}
          aria-pressed={mode === 'supply'}
          disabled={isBusy}
          onClick={() => setMode('supply')}
        >
          Supply
        </button>
        <button
          type="button"
          className={btnToggleClass(mode === 'withdraw')}
          aria-pressed={mode === 'withdraw'}
          disabled={isBusy}
          onClick={() => setMode('withdraw')}
        >
          Withdraw
        </button>
      </div>
      <p className={HINT}>{MODE_EXPLANATION[mode]}</p>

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
            onChange={(event) => setSymbol(event.target.value)}
          >
            {aaveSepoliaReserves.map((option) => (
              <option key={option.symbol} value={option.symbol}>
                {option.symbol}
              </option>
            ))}
          </select>
          <div className="mt-2 flex items-center justify-between gap-3 text-text text-[11px]">
            <span>
              Wallet{' '}
              <strong className="text-text-h font-mono font-medium">
                {walletBalance === undefined ? '…' : formatTokenAmount(walletBalance, reserve.underlying.decimals)}
              </strong>
            </span>
            <span>
              Supplied{' '}
              <strong className="text-text-h font-mono font-medium">
                {aTokenBalance === undefined ? '…' : formatTokenAmount(aTokenBalance, reserve.underlying.decimals)}
              </strong>
            </span>
          </div>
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
                onClick={handleMax}
              >
                Max
              </button>
            )}
          </div>
          <div className="flex items-stretch gap-2">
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
              className={AMOUNT_INPUT}
              onChange={(event) => setAmountInput(event.target.value)}
            />
            <span className="shrink-0 flex items-center px-3 rounded-lg border border-border bg-bg text-text-h font-medium">
              {reserve.symbol}
            </span>
          </div>
          {showAmountError && amountResult && !amountResult.valid && (
            <p id="aave-amount-error" className={FIELD_ERROR}>
              {amountResult.error}
            </p>
          )}
          <div className="mt-2 flex items-center justify-between gap-3 text-text text-[11px]">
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
                onChange={(event) => setWithdrawAll(event.target.checked)}
              />
              Withdraw all (principal + accrued interest)
            </label>
          </div>
        )}

        {mode === 'supply' && amountResult?.valid && (
          <div className={TRANSACTION_SUMMARY}>
            <p className={TRANSACTION_SUMMARY_TITLE}>Review supply</p>
            <div className={TRANSACTION_SUMMARY_ROW}>
              <span>You supply</span>
              <strong className={TRANSACTION_SUMMARY_ROW_STRONG}>{`${formatTokenAmount(amountResult.amount, reserve.underlying.decimals)} ${reserve.symbol}`}</strong>
            </div>
            <div className={TRANSACTION_SUMMARY_ROW}>
              <span>From</span>
              <strong className={TRANSACTION_SUMMARY_ROW_STRONG}>Wallet balance</strong>
            </div>
            <div className={TRANSACTION_SUMMARY_ROW}>
              <span>To</span>
              <strong className={TRANSACTION_SUMMARY_ROW_STRONG}>Aave v3 Sepolia Pool</strong>
            </div>
            <div className={TRANSACTION_SUMMARY_ROW}>
              <span>Approval</span>
              <strong className={TRANSACTION_SUMMARY_ROW_STRONG}>{needsApproval ? 'Required' : 'Already approved'}</strong>
            </div>
          </div>
        )}

        {mode === 'withdraw' &&
          (withdrawAll ? aTokenBalance !== undefined && aTokenBalance > 0n : amountResult?.valid) && (
          <div className={TRANSACTION_SUMMARY}>
            <p className={TRANSACTION_SUMMARY_TITLE}>Review withdrawal</p>
            <div className={TRANSACTION_SUMMARY_ROW}>
              <span>You withdraw</span>
              <strong className={TRANSACTION_SUMMARY_ROW_STRONG}>
                {withdrawAll
                  ? `All supplied ${reserve.symbol}`
                  : `${formatTokenAmount(amountResult && amountResult.valid ? amountResult.amount : 0n, reserve.underlying.decimals)} ${reserve.symbol}`}
              </strong>
            </div>
            <div className={TRANSACTION_SUMMARY_ROW}>
              <span>From</span>
              <strong className={TRANSACTION_SUMMARY_ROW_STRONG}>Aave supplied balance</strong>
            </div>
            <div className={TRANSACTION_SUMMARY_ROW}>
              <span>To</span>
              <strong className={TRANSACTION_SUMMARY_ROW_STRONG}>Connected wallet</strong>
            </div>
          </div>
        )}

        <button type="submit" className={cx(BTN, 'w-full text-center mt-2')} disabled={isSubmitDisabled}>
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
