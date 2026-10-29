import { useState, type FormEvent } from 'react'
import { useConnection } from 'wagmi'
import { getExplorerTxUrl } from '../../config/tokens'
import { useCurrentUsername, useUsernameRegistryAction } from '../../hooks/useUsernameRegistry'
import {
  MAX_USERNAME_LENGTH,
  MIN_USERNAME_LENGTH,
  isValidUsernameFormat,
  normalizeUsernameInput,
} from '../../utils/usernameInput'
import { Panel, PanelMessage } from '../ui/Panel'
import {
  BTN,
  BTN_OUTLINE,
  BTN_ROW,
  FIELD,
  FIELD_ERROR,
  FIELD_INPUT,
  FIELD_LABEL,
  HINT,
  PANEL_TITLE_INLINE,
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

// Assumes the caller (WalletPage) already confirmed the wallet is connected
// on Sepolia. Collapsed by default: username status is secondary to the
// portfolio summary and balances above, and is already summarized in the
// disclosure's own header, so it doesn't need to dominate the page.
function UsernameManager() {
  const { address } = useConnection()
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

  const isBusy = status === 'wallet_confirmation' || status === 'pending'

  if (!isRegistryConfigured) {
    return (
      <Panel wide>
        <h2 className={PANEL_TITLE_INLINE}>Account</h2>
        <PanelMessage variant="warning" className="mt-4">
          The username registry is not configured for this deployment (missing
          VITE_USERNAME_REGISTRY_ADDRESS). @usernames are unavailable until it is set.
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
      <div
        role="status"
        className="username-success-banner mt-4 flex items-start gap-3 rounded-xl border border-accent-border bg-accent-bg p-4"
      >
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-base font-bold text-white"
        >
          ✓
        </span>
        <div className="min-w-0">
          <p className="m-0 text-[15px] font-semibold text-text-h">
            {action === 'release'
              ? 'Username released'
              : action === 'change'
                ? 'Username changed'
                : 'Username registered'}
          </p>
          <a
            href={getExplorerTxUrl(txHash)}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-block text-[13px] font-medium text-accent underline underline-offset-2"
            aria-label="View username transaction on Sepolia Etherscan (opens in a new tab)"
          >
            View on Etherscan ↗
          </a>
        </div>
      </div>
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
    <Panel as="details" wide className="group">
      <summary className="flex cursor-pointer select-none list-none items-center justify-between gap-3 py-1 rounded-lg [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2">
        <h2 className={PANEL_TITLE_INLINE}>Account</h2>
        <span className="flex items-center gap-2 text-[13px] text-text">
          <span>{isLoading ? 'Loading…' : username ? `@${username}` : 'No username yet'}</span>
          <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-180">
            ⌄
          </span>
        </span>
      </summary>

      <div className="mt-4">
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
      </div>
    </Panel>
  )
}

export default UsernameManager
