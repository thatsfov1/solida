import { sepoliaStablecoins, getExplorerTxUrl } from '../../config/tokens'
import type { UseTransferFormStateResult } from '../../hooks/useTransferFormState'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import { shortenHash } from '../../utils/shortenHash'
import CopyButton from '../ui/CopyButton'
import { Panel, PanelMessage } from '../ui/Panel'
import {
  AMOUNT_INPUT,
  BTN,
  BTN_GHOST,
  FIELD,
  FIELD_ERROR,
  FIELD_INPUT,
  FIELD_LABEL,
  FIELD_LABEL_ROW,
  HINT,
  RECIPIENT_BADGE,
  RECIPIENT_BADGE_ADDRESS,
  RECIPIENT_RESOLVED_ADDRESS,
  TRANSACTION_SUMMARY,
  TRANSACTION_SUMMARY_ROW,
  TRANSACTION_SUMMARY_ROW_STRONG,
  TRANSACTION_SUMMARY_TITLE,
  cx,
} from '../ui/classNames'

// Assumes the caller (TransferPage) already confirmed the wallet is
// connected on Sepolia. Purely presentational: all state and business logic
// live in useTransferFormState, shared with the transfer-flow companion.
function TransferForm(props: UseTransferFormStateResult) {
  const {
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
    normalizedUsername,
    amountResult,
    showRecipientError,
    recipientErrorMessage,
    showAmountError,
    isSubmitDisabled,
    handleSubmit,
    status,
    errorMessage,
    txHash,
  } = props

  return (
    <Panel wide>
      <form onSubmit={handleSubmit} noValidate>
        <div className={FIELD}>
          <label htmlFor="transfer-recipient" className={FIELD_LABEL}>
            Recipient
          </label>
          <input
            id="transfer-recipient"
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="0x… or @username"
            value={recipientInput}
            disabled={isBusy}
            aria-invalid={showRecipientError}
            aria-describedby={showRecipientError ? 'transfer-recipient-error' : undefined}
            className={FIELD_INPUT}
            onChange={(event) => setRecipientInput(event.target.value)}
          />
          {recipientOutcome.status === 'resolving' && <p className={HINT}>Verifying @{normalizedUsername}…</p>}
          {recipientOutcome.status === 'resolved' && recipientOutcome.result.valid && (
            <p className={HINT}>
              {recipientOutcome.source === 'username' ? (
                <>
                  <span className={RECIPIENT_BADGE}>@{normalizedUsername}</span> resolved to{' '}
                  <span className={RECIPIENT_RESOLVED_ADDRESS}>{recipientOutcome.result.address}</span>
                  <CopyButton value={recipientOutcome.result.address} label="resolved recipient address" />
                </>
              ) : (
                <>
                  <span className={cx(RECIPIENT_BADGE, RECIPIENT_BADGE_ADDRESS)}>address</span>{' '}
                  <span className={RECIPIENT_RESOLVED_ADDRESS}>{recipientOutcome.result.address}</span>
                  <CopyButton value={recipientOutcome.result.address} label="recipient address" />
                </>
              )}
            </p>
          )}
          {showRecipientError && recipientErrorMessage && (
            <p id="transfer-recipient-error" className={FIELD_ERROR}>
              {recipientErrorMessage}
            </p>
          )}
        </div>

        <div className={FIELD}>
          <div className={FIELD_LABEL_ROW}>
            <label htmlFor="transfer-amount" className={FIELD_LABEL}>
              Amount
            </label>
            {tokenBalance !== undefined && (
              <button
                type="button"
                className={cx(BTN_GHOST, 'min-h-[28px]')}
                disabled={isBusy || tokenBalance === 0n}
                onClick={handleMax}
              >
                Max
              </button>
            )}
          </div>
          <div className="flex items-stretch gap-2">
            <input
              id="transfer-amount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.0"
              value={amountInput}
              disabled={isBusy}
              aria-invalid={showAmountError}
              aria-describedby={showAmountError ? 'transfer-amount-error' : undefined}
              className={AMOUNT_INPUT}
              onChange={(event) => setAmountInput(event.target.value)}
            />
            <label htmlFor="transfer-token" className="sr-only">
              Token
            </label>
            <select
              id="transfer-token"
              value={symbol}
              disabled={isBusy}
              className={cx(FIELD_INPUT, 'w-24 shrink-0 text-center font-medium')}
              onChange={(event) => setSymbol(event.target.value)}
            >
              {sepoliaStablecoins.map((option) => (
                <option key={option.symbol} value={option.symbol}>
                  {option.symbol}
                </option>
              ))}
            </select>
          </div>
          {showAmountError && !amountResult.valid && (
            <p id="transfer-amount-error" className={FIELD_ERROR}>
              {amountResult.error}
            </p>
          )}
          <div className="mt-2 flex items-center justify-between gap-3 text-text text-[11px]">
            <span>Available</span>
            <span className="text-text-h font-mono">
              {tokenBalance === undefined ? 'Loading…' : `${formatTokenAmount(tokenBalance, token.decimals)} ${token.symbol}`}
            </span>
          </div>
        </div>

        {recipientResult?.valid && amountResult.valid && (
          <div className={TRANSACTION_SUMMARY}>
            <p className={TRANSACTION_SUMMARY_TITLE}>Review transfer</p>
            <div className={TRANSACTION_SUMMARY_ROW}>
              <span>You send</span>
              <strong className={TRANSACTION_SUMMARY_ROW_STRONG}>{`${formatTokenAmount(amountResult.amount, token.decimals)} ${token.symbol}`}</strong>
            </div>
            <div className={TRANSACTION_SUMMARY_ROW}>
              <span>Recipient</span>
              <strong className={TRANSACTION_SUMMARY_ROW_STRONG}>
                {recipientOutcome.status === 'resolved' && recipientOutcome.source === 'username'
                  ? `@${normalizedUsername} / ${shortenHash(recipientResult.address)}`
                  : shortenHash(recipientResult.address)}
              </strong>
            </div>
            <div className={TRANSACTION_SUMMARY_ROW}>
              <span>Network</span>
              <strong className={TRANSACTION_SUMMARY_ROW_STRONG}>Sepolia testnet</strong>
            </div>
          </div>
        )}

        <button type="submit" className={cx(BTN, 'w-full text-center mt-2')} disabled={isSubmitDisabled}>
          {status === 'wallet_confirmation'
            ? 'Confirm in wallet…'
            : status === 'pending'
              ? 'Sending…'
              : 'Send'}
        </button>
      </form>

      {status === 'error' && errorMessage && (
        <PanelMessage variant="error" role="alert">
          {errorMessage}
        </PanelMessage>
      )}

      {status === 'success' && txHash && (
        <PanelMessage variant="success" role="status">
          Transfer confirmed.{' '}
          <a
            href={getExplorerTxUrl(txHash)}
            target="_blank"
            rel="noreferrer"
            aria-label="View transfer transaction on Sepolia Etherscan (opens in a new tab)"
          >
            View on Etherscan
          </a>
        </PanelMessage>
      )}
    </Panel>
  )
}

export default TransferForm
