import { useState, type FormEvent } from 'react'
import { useConnection } from 'wagmi'
import { getExplorerTxUrl, sepoliaStablecoins, stablecoinChainId } from '../config/tokens'
import { useStablecoinBalances } from '../hooks/useStablecoinBalances'
import { useStablecoinTransfer } from '../hooks/useStablecoinTransfer'
import { validateAmount, validateRecipient } from '../utils/transferValidation'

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

  const isWrongNetwork = isConnected && chainId !== stablecoinChainId
  const isBusy = status === 'wallet_confirmation' || status === 'pending'

  const recipientResult = validateRecipient(recipientInput, address)
  const amountResult = validateAmount(amountInput, token.decimals, tokenBalance, token.symbol)

  const showRecipientError = (submitAttempted || recipientInput.trim() !== '') && !recipientResult.valid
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
    if (!recipientResult.valid || !amountResult.valid) return

    transfer({ token, recipient: recipientResult.address, amount: amountResult.amount })
  }

  if (!isConnected) {
    return (
      <section className="transfer">
        <p className="transfer-message">Connect your wallet to send a stablecoin transfer.</p>
      </section>
    )
  }

  if (isWrongNetwork) {
    return (
      <section className="transfer">
        <p className="transfer-message transfer-message--warning">
          Transfers are only available on Sepolia (chain {stablecoinChainId}). Switch networks to
          send a transfer.
        </p>
      </section>
    )
  }

  return (
    <section className="transfer">
      <h2 className="transfer-title">Send Stablecoin</h2>
      <form className="transfer-form" onSubmit={handleSubmit} noValidate>
        <div className="transfer-field">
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

        <div className="transfer-field">
          <label htmlFor="transfer-recipient">Recipient address</label>
          <input
            id="transfer-recipient"
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="0x..."
            value={recipientInput}
            disabled={isBusy}
            aria-invalid={showRecipientError}
            aria-describedby={showRecipientError ? 'transfer-recipient-error' : undefined}
            onChange={(event) => {
              setRecipientInput(event.target.value)
              handleFieldChange()
            }}
          />
          {showRecipientError && !recipientResult.valid && (
            <p id="transfer-recipient-error" className="transfer-field-error">
              {recipientResult.error}
            </p>
          )}
        </div>

        <div className="transfer-field">
          <label htmlFor="transfer-amount">Amount</label>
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
            <p id="transfer-amount-error" className="transfer-field-error">
              {amountResult.error}
            </p>
          )}
        </div>

        <button type="submit" className="transfer-submit" disabled={isBusy}>
          {status === 'wallet_confirmation'
            ? 'Confirm in wallet…'
            : status === 'pending'
              ? 'Sending…'
              : 'Send'}
        </button>
      </form>

      {status === 'error' && errorMessage && (
        <p className="transfer-message transfer-message--error">{errorMessage}</p>
      )}

      {status === 'success' && txHash && (
        <p className="transfer-message transfer-message--success">
          Transfer confirmed.{' '}
          <a href={getExplorerTxUrl(txHash)} target="_blank" rel="noreferrer">
            View on Etherscan
          </a>
        </p>
      )}
    </section>
  )
}

export default TransferForm
