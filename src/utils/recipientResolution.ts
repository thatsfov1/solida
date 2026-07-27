import type { Address } from 'viem'
import type { UseUsernameResolutionResult } from '../hooks/useUsernameResolution'
import { validateRecipient, type RecipientValidationResult } from './transferValidation'

export type RecipientSource = 'address' | 'username'

export type ResolvedRecipient =
  | { status: 'empty' }
  | { status: 'invalid_username'; error: string }
  | { status: 'registry_unavailable'; error: string }
  | { status: 'resolving' }
  | { status: 'not_found'; error: string }
  | { status: 'resolved'; source: RecipientSource; result: RecipientValidationResult }

// Combines the Transfer form's raw recipient input with the live
// useUsernameResolution() read into a single outcome the form can render and
// submit from. Kept as a pure function (no hooks) so it can be unit tested
// directly with a hand-built UseUsernameResolutionResult, without mocking
// wagmi/viem contract reads.
export function resolveRecipient(
  rawInput: string,
  resolution: UseUsernameResolutionResult,
  connectedAddress: Address | undefined,
): ResolvedRecipient {
  if (!resolution.isUsernameInput) {
    if (rawInput.trim() === '') {
      return { status: 'empty' }
    }
    return { status: 'resolved', source: 'address', result: validateRecipient(rawInput, connectedAddress) }
  }

  if (!resolution.isValidFormat) {
    return {
      status: 'invalid_username',
      error: 'Usernames are 3-20 characters: lowercase letters, digits, and underscore only.',
    }
  }

  if (!resolution.isRegistryConfigured) {
    return {
      status: 'registry_unavailable',
      error: 'The @username registry is not configured for this deployment.',
    }
  }

  if (resolution.isResolving) {
    return { status: 'resolving' }
  }

  if (resolution.isNotFound) {
    return { status: 'not_found', error: `@${resolution.normalizedUsername} is not registered.` }
  }

  if (resolution.resolvedAddress !== undefined) {
    return {
      status: 'resolved',
      source: 'username',
      result: validateRecipient(resolution.resolvedAddress, connectedAddress),
    }
  }

  // Format-valid, registry configured, not yet flagged resolving/not-found/resolved:
  // the read hasn't reported back yet (e.g. still enabling on the first render).
  return { status: 'resolving' }
}
