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
import CopyButton from '../ui/CopyButton'
import EmptyState from '../ui/EmptyState'
import { Panel, PanelTitle, PanelMessage } from '../ui/Panel'
import ConnectWalletButton from './ConnectWalletButton'
import {
  BTN,
  BTN_OUTLINE,
  BTN_ROW,
  FIELD,
  FIELD_ERROR,
  FIELD_INPUT,
  FIELD_LABEL,
  HINT,
  btnToggleClass,
} from '../ui/classNames'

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
      <Panel>
        <PanelTitle>Username</PanelTitle>
        <PanelMessage variant="warning">
          The username registry is not configured for this deployment (missing
          VITE_USERNAME_REGISTRY_ADDRESS). @usernames are unavailable until it is set.
        </PanelMessage>
      </Panel>
    )
  }

  if (isWrongNetwork) {
    return (
      <Panel>
        <PanelTitle>Username</PanelTitle>
        <PanelMessage variant="warning">
          Username management is only available on Sepolia (chain {usernameRegistryChainId}). Switch
          networks to continue.
        </PanelMessage>
      </Panel>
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
      <PanelMessage variant="error" role="alert">
        {errorMessage}
      </PanelMessage>
    ) : status === 'success' && txHash ? (
      <PanelMessage variant="success" role="status">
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
      </PanelMessage>
    ) : null

  function usernameField(formAction: FormAction, submitLabel: string, busyLabel: string) {
    return (
      <form onSubmit={(event) => handleSubmit(event, formAction)} noValidate>
        <div className={FIELD}>
          <label htmlFor="username-input" className={FIELD_LABEL}>
            {formAction === 'register' ? 'Username' : 'New username'}
          </label>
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
            className={FIELD_INPUT}
            onChange={(event) => {
              setFormInput(event.target.value)
              handleFieldChange()
            }}
          />
          {showFormatError && formatError && (
            <p id="username-input-error" className={FIELD_ERROR}>
              {formatError}
            </p>
          )}
        </div>
        <div className={BTN_ROW}>
          <button type="submit" className={BTN} disabled={isBusy}>
            {isBusy && action === formAction ? busyLabel : submitLabel}
          </button>
          {formAction === 'change' && (
            <button type="button" className={BTN_OUTLINE} disabled={isBusy} onClick={() => openForm('change')}>
              Cancel
            </button>
          )}
        </div>
      </form>
    )
  }

  return (
    <Panel>
      <PanelTitle>Username</PanelTitle>

      <dl className="flex flex-col gap-2.5 m-0">
        <div className="flex items-baseline justify-between text-[13px]">
          <dt className="text-text">Address</dt>
          <dd className="m-0 inline-flex items-center gap-2 text-text-h font-mono">
            <span className="whitespace-nowrap">{address ? shortenHash(address) : '—'}</span>
            {address && <CopyButton value={address} label="wallet address" />}
          </dd>
        </div>
        <div className="flex items-baseline justify-between text-[13px]">
          <dt className="text-text">Username</dt>
          <dd className="m-0 text-text-h font-mono">
            {isLoading ? 'Loading…' : username ? `@${username}` : 'Not registered'}
          </dd>
        </div>
      </dl>

      <p className={HINT}>
        @usernames are specific to this app&apos;s Sepolia registry contract - they are not ENS and
        do not resolve anywhere outside this dApp.
      </p>

      {!isLoading && !username && usernameField('register', 'Register', 'Registering…')}

      {!isLoading && username && (
        <>
          <div className={BTN_ROW} role="group" aria-label="Username actions">
            <button
              type="button"
              className={btnToggleClass(openAction === 'change')}
              aria-pressed={openAction === 'change'}
              disabled={isBusy}
              onClick={() => openForm('change')}
            >
              Change
            </button>
            <button
              type="button"
              className={btnToggleClass(openAction === 'release')}
              aria-pressed={openAction === 'release'}
              disabled={isBusy}
              onClick={() => openForm('release')}
            >
              Release
            </button>
          </div>

          {openAction === 'change' && usernameField('change', 'Change username', 'Changing…')}

          {openAction === 'release' && (
            <div className="mt-3">
              <PanelMessage variant="warning">
                Releasing @{username} frees it for any other wallet to register. This cannot be
                undone.
              </PanelMessage>
              <div className={BTN_ROW}>
                <button type="button" className={BTN} disabled={isBusy} onClick={handleRelease}>
                  {isBusy && action === 'release' ? 'Releasing…' : 'Confirm release'}
                </button>
                <button
                  type="button"
                  className={BTN_OUTLINE}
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
    </Panel>
  )
}

export default UsernameManager
