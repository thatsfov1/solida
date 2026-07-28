import { useState, type FormEvent } from 'react'
import { useConnection } from 'wagmi'
import { getExplorerTxUrl } from '../../config/tokens'
import { usernameRegistryChainId } from '../../config/usernameRegistry'
import { useCurrentUsername, useUsernameRegistryAction } from '../../hooks/useUsernameRegistry'
import { isWrongNetwork as checkWrongNetwork } from '../../utils/networkGuard'
import { shortenHash } from '../../utils/shortenHash'
import {
  MAX_USERNAME_LENGTH,
  MIN_USERNAME_LENGTH,
  isValidUsernameFormat,
  normalizeUsernameInput,
} from '../../utils/usernameInput'
import '../ui/Panel.css'
import CopyButton from '../ui/CopyButton'
import EmptyState from '../ui/EmptyState'
import ConnectWalletButton from './ConnectWalletButton'
import './WalletSummary.css'
import './UsernameManager.css'

type FormAction = 'register' | 'change'
type PanelAction = FormAction | 'release'

// Mirrors UsernameRegistry.sol's on-chain rules (see usernameInput.ts) so the
// form can reject an obviously invalid submission before a wallet prompt,
// while still reporting exactly why - the on-chain revert is the only
// authority, this is just a fast, friendly pre-check.
function usernameFormatError(input: string): string | undefined {
  if (input === '') return 'Username is required.'
  if (input.trim() !== input) return 'Remove leading or trailing whitespace.'
  if (/\s/.test(input)) return 'Usernames cannot contain whitespace.'
  if (input.startsWith('@')) return "Don't include the @ - it's added automatically."
  if (!isValidUsernameFormat(input)) {
    return `Use ${MIN_USERNAME_LENGTH}-${MAX_USERNAME_LENGTH} lowercase letters, digits, or underscores.`
  }
  return undefined
}

function UsernameManager() {
  const { address, isConnected, chainId } = useConnection()
  const { username, isLoading, refetch, isRegistryConfigured } = useCurrentUsername(address)

  const [formInput, setFormInput] = useState('')
  const [openAction, setOpenAction] = useState<PanelAction | undefined>(undefined)
  const [submitAttempted, setSubmitAttempted] = useState(false)

  const { status, action, errorMessage, txHash, register, changeUsername, releaseUsername, reset } =
    useUsernameRegistryAction({
      onConfirmed: () => {
        refetch()
        setFormInput('')
        setSubmitAttempted(false)
        setOpenAction(undefined)
      },
    })

  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, usernameRegistryChainId)
  const isBusy = status === 'wallet_confirmation' || status === 'pending'

  if (!isConnected) {
    return (
      <EmptyState
        title="Connect to manage a username"
        description="Connect a Sepolia wallet to register or update your app-specific @username."
        action={<ConnectWalletButton />}
      />
    )
  }

  if (!isRegistryConfigured) {
    return (
      <section className="panel">
        <h2 className="panel-title">Username</h2>
        <p className="panel-message panel-message--warning">
          The username registry is not configured for this deployment (missing
          VITE_USERNAME_REGISTRY_ADDRESS). @usernames are unavailable until it is set.
        </p>
      </section>
    )
  }

  if (isWrongNetwork) {
    return (
      <section className="panel">
        <h2 className="panel-title">Username</h2>
        <p className="panel-message panel-message--warning">
          Username management is only available on Sepolia (chain {usernameRegistryChainId}). Switch
          networks to continue.
        </p>
      </section>
    )
  }

  const formatError = usernameFormatError(formInput)
  const showFormatError = (submitAttempted || formInput !== '') && formatError !== undefined

  function handleFieldChange() {
    // A fresh edit after a finished attempt starts a clean slate rather than
    // leaving a stale error or success message next to newly-typed input.
    if (status === 'error' || status === 'success') reset()
  }

  function openForm(next: PanelAction) {
    if (isBusy) return
    setOpenAction((current) => (current === next ? undefined : next))
    setFormInput('')
    setSubmitAttempted(false)
    handleFieldChange()
  }

  function handleSubmit(event: FormEvent, formAction: FormAction) {
    event.preventDefault()
    setSubmitAttempted(true)
    if (isBusy || formatError) return

    const normalized = normalizeUsernameInput(formInput)
    if (formAction === 'register') register(normalized)
    else changeUsername(normalized)
  }

  function handleRelease() {
    if (isBusy) return
    releaseUsername()
  }

  const statusMessage =
    status === 'error' && errorMessage ? (
      <p className="panel-message panel-message--error" role="alert">
        {errorMessage}
      </p>
    ) : status === 'success' && txHash ? (
      <p className="panel-message panel-message--success" role="status">
        {action === 'release'
          ? 'Username released.'
          : action === 'change'
            ? 'Username changed.'
            : 'Username registered.'}{' '}
        <a
          href={getExplorerTxUrl(txHash)}
          target="_blank"
          rel="noreferrer"
          aria-label={`View username transaction on Sepolia Etherscan (opens in a new tab)`}
        >
          View on Etherscan
        </a>
      </p>
    ) : null

  function usernameField(formAction: FormAction, submitLabel: string, busyLabel: string) {
    return (
      <form onSubmit={(event) => handleSubmit(event, formAction)} noValidate>
        <div className="field">
          <label htmlFor="username-input">{formAction === 'register' ? 'Username' : 'New username'}</label>
          <input
            id="username-input"
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="alice"
            value={formInput}
            disabled={isBusy}
            aria-invalid={showFormatError}
            aria-describedby={showFormatError ? 'username-input-error' : undefined}
            onChange={(event) => {
              setFormInput(event.target.value)
              handleFieldChange()
            }}
          />
          {showFormatError && formatError && (
            <p id="username-input-error" className="field-error">
              {formatError}
            </p>
          )}
        </div>
        <div className="btn-row">
          <button type="submit" className="btn" disabled={isBusy}>
            {isBusy && action === formAction ? busyLabel : submitLabel}
          </button>
          {formAction === 'change' && (
            <button type="button" className="btn--outline" disabled={isBusy} onClick={() => openForm('change')}>
              Cancel
            </button>
          )}
        </div>
      </form>
    )
  }

  return (
    <section className="panel">
      <h2 className="panel-title">Username</h2>

      <dl className="wallet-summary-list">
        <div className="wallet-summary-row">
          <dt>Address</dt>
          <dd className="wallet-summary-value">
            <span className="wallet-summary-address">{address ? shortenHash(address) : '—'}</span>
            {address && <CopyButton value={address} label="wallet address" />}
          </dd>
        </div>
        <div className="wallet-summary-row">
          <dt>Username</dt>
          <dd>{isLoading ? 'Loading…' : username ? `@${username}` : 'Not registered'}</dd>
        </div>
      </dl>

      <p className="hint">
        @usernames are specific to this app&apos;s Sepolia registry contract - they are not ENS and
        do not resolve anywhere outside this dApp.
      </p>

      {!isLoading && !username && usernameField('register', 'Register', 'Registering…')}

      {!isLoading && username && (
        <>
          <div className="btn-row" role="group" aria-label="Username actions">
            <button
              type="button"
              className={openAction === 'change' ? 'btn--toggle is-active' : 'btn--toggle'}
              aria-pressed={openAction === 'change'}
              disabled={isBusy}
              onClick={() => openForm('change')}
            >
              Change
            </button>
            <button
              type="button"
              className={openAction === 'release' ? 'btn--toggle is-active' : 'btn--toggle'}
              aria-pressed={openAction === 'release'}
              disabled={isBusy}
              onClick={() => openForm('release')}
            >
              Release
            </button>
          </div>

          {openAction === 'change' && usernameField('change', 'Change username', 'Changing…')}

          {openAction === 'release' && (
            <div className="username-release-confirm">
              <p className="panel-message panel-message--warning">
                Releasing @{username} frees it for any other wallet to register. This cannot be
                undone.
              </p>
              <div className="btn-row">
                <button type="button" className="btn" disabled={isBusy} onClick={handleRelease}>
                  {isBusy && action === 'release' ? 'Releasing…' : 'Confirm release'}
                </button>
                <button
                  type="button"
                  className="btn--outline"
                  disabled={isBusy}
                  onClick={() => openForm('release')}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {statusMessage}
    </section>
  )
}

export default UsernameManager
