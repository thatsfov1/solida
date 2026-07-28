import { useState, type FormEvent } from 'react'
import { useConnection } from 'wagmi'
import { getExplorerTxUrl, sepoliaStablecoins, stablecoinChainId } from '../../config/tokens'
import { useStablecoinBalances } from '../../hooks/useStablecoinBalances'
import { useStablecoinTransfer } from '../../hooks/useStablecoinTransfer'
import { useUsernameResolution } from '../../hooks/useUsernameResolution'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import { isWrongNetwork as checkWrongNetwork } from '../../utils/networkGuard'
import { resolveRecipient } from '../../utils/recipientResolution'
import { shortenHash } from '../../utils/shortenHash'
import { validateAmount } from '../../utils/transferValidation'
import ConnectWalletButton from '../wallet/ConnectWalletButton'
import CopyButton from '../ui/CopyButton'
import EmptyState from '../ui/EmptyState'
import '../ui/Panel.css'

function TransferForm() {
  const { address, isConnected, chainId } = useConnection()
  const { balances, refetch: refetchBalances } = useStablecoinBalances()

  const [symbol, setSymbol] = useState(sepoliaStablecoins[0].symbol)
  const [recipientInput, setRecipientInput] = useState('')
  const [amountInput, setAmountInput] = useState('')
  const [submitAttempted, setSubmitAttempted] = useState(false)

  const { status, errorMessage, txHash, transfer, reset } = useStablecoinTransfer({
    onConfirmed: () => {
      refetchBalances()
      setRecipientInput('')
      setAmountInput('')
      setSubmitAttempted(false)
    },
  })

  const token = sepoliaStablecoins.find((candidate) => candidate.symbol === symbol) ?? sepoliaStablecoins[0]
  const tokenBalance = balances.find((entry) => entry.token.address === token.address)?.balance

  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, stablecoinChainId)
  const isBusy = status === 'wallet_confirmation' || status === 'pending'

  const usernameResolution = useUsernameResolution(recipientInput)
  const recipientOutcome = resolveRecipient(recipientInput, usernameResolution, address)
  const recipientResult =
    recipientOutcome.status === 'resolved' ? recipientOutcome.result : undefined
  const amountResult = validateAmount(amountInput, token.decimals, tokenBalance, token.symbol)

  const recipientErrorMessage =
    recipientOutcome.status === 'invalid_username' ||
    recipientOutcome.status === 'registry_unavailable' ||
    recipientOutcome.status === 'not_found'
      ? recipientOutcome.error
      : recipientResult && !recipientResult.valid
        ? recipientResult.error
        : undefined
  const showRecipientError =
    (submitAttempted || recipientInput.trim() !== '') && recipientErrorMessage !== undefined
  const showAmountError = (submitAttempted || amountInput.trim() !== '') && !amountResult.valid

  function handleFieldChange() {
    // A fresh edit after a finished attempt starts a clean slate rather than
    // leaving a stale error or success message next to newly-typed input.
    if (status === 'error' || status === 'success') {
      reset()
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitAttempted(true)

    if (!isConnected || isWrongNetwork || isBusy) return
    if (!recipientResult || !recipientResult.valid || !amountResult.valid) return

    transfer({ token, recipient: recipientResult.address, amount: amountResult.amount })
  }

  if (!isConnected) {
    return (
      <EmptyState
        title="Connect to send"
        description="Connect a Sepolia wallet to send supported stablecoins."
        action={<ConnectWalletButton />}
      />
    )
  }

  if (isWrongNetwork) {
    return (
      <section className="panel">
        <p className="panel-message panel-message--warning">
          Transfers are only available on Sepolia (chain {stablecoinChainId}). Switch networks to
          send a transfer.
        </p>
      </section>
    )
  }

  return (
    <section className="panel">
      <h2 className="panel-title">Send Stablecoin</h2>
      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="transfer-token">Token</label>
          <select
            id="transfer-token"
            value={symbol}
            disabled={isBusy}
            onChange={(event) => {
              setSymbol(event.target.value)
              handleFieldChange()
            }}
          >
            {sepoliaStablecoins.map((option) => (
              <option key={option.symbol} value={option.symbol}>
                {option.symbol}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="transfer-recipient">Recipient address or @username</label>
          <input
            id="transfer-recipient"
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="0x... or @alice"
            value={recipientInput}
            disabled={isBusy}
            aria-invalid={showRecipientError}
            aria-describedby={showRecipientError ? 'transfer-recipient-error' : undefined}
            onChange={(event) => {
              setRecipientInput(event.target.value)
              handleFieldChange()
            }}
          />
          {recipientOutcome.status === 'resolving' && (
            <p className="hint">Resolving @{usernameResolution.normalizedUsername}…</p>
          )}
          {recipientOutcome.status === 'resolved' && recipientOutcome.result.valid && (
            <p className="hint">
              {recipientOutcome.source === 'username' ? (
                <>
                  <span className="recipient-source-badge">@username</span> resolved to{' '}
                  <span className="recipient-resolved-address">{recipientOutcome.result.address}</span>
                  <CopyButton value={recipientOutcome.result.address} label="resolved recipient address" />
                </>
              ) : (
                <>
                  <span className="recipient-source-badge recipient-source-badge--address">
                    address
                  </span>{' '}
                  <span className="recipient-resolved-address">{recipientOutcome.result.address}</span>
                  <CopyButton value={recipientOutcome.result.address} label="recipient address" />
                </>
              )}
            </p>
          )}
          {showRecipientError && recipientErrorMessage && (
            <p id="transfer-recipient-error" className="field-error">
              {recipientErrorMessage}
            </p>
          )}
        </div>

        <div className="field">
          <div className="field-label-row">
            <label htmlFor="transfer-amount">Amount</label>
            {tokenBalance !== undefined && (
              <button
                type="button"
                className="btn--ghost"
                disabled={isBusy || tokenBalance === 0n}
                onClick={() => {
                  setAmountInput(formatTokenAmount(tokenBalance, token.decimals))
                  handleFieldChange()
                }}
              >
                Max
              </button>
            )}
          </div>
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
            onChange={(event) => {
              setAmountInput(event.target.value)
              handleFieldChange()
            }}
          />
          {showAmountError && !amountResult.valid && (
            <p id="transfer-amount-error" className="field-error">
              {amountResult.error}
            </p>
          )}
          <div className="field-balance">
            <span>Available</span>
            <span className="field-balance-value">
              {tokenBalance === undefined ? 'Loading…' : `${formatTokenAmount(tokenBalance, token.decimals)} ${token.symbol}`}
            </span>
          </div>
        </div>

        {recipientResult?.valid && amountResult.valid && (
          <div className="transaction-summary">
            <p className="transaction-summary-title">Review transfer</p>
            <div className="transaction-summary-row">
              <span>Send</span>
              <strong>{`${formatTokenAmount(amountResult.amount, token.decimals)} ${token.symbol}`}</strong>
            </div>
            <div className="transaction-summary-row">
              <span>To</span>
              <strong>{shortenHash(recipientResult.address)}</strong>
            </div>
          </div>
        )}

        <button type="submit" className="btn" disabled={isBusy}>
          {status === 'wallet_confirmation'
            ? 'Confirm in wallet…'
            : status === 'pending'
              ? 'Sending…'
              : 'Send'}
        </button>
      </form>

      {status === 'error' && errorMessage && (
        <p className="panel-message panel-message--error" role="alert">
          {errorMessage}
        </p>
      )}

      {status === 'success' && txHash && (
        <p className="panel-message panel-message--success" role="status">
          Transfer confirmed.{' '}
          <a
            href={getExplorerTxUrl(txHash)}
            target="_blank"
            rel="noreferrer"
            aria-label="View transfer transaction on Sepolia Etherscan (opens in a new tab)"
          >
            View on Etherscan
          </a>
        </p>
      )}
    </section>
  )
}

export default TransferForm
