// Mirrors UsernameRegistry.sol's on-chain rules exactly, so the frontend can
// reject an obviously invalid username before spending a read call:
// lowercase ASCII letters, digits, and underscore only, 3-20 characters.
export const MIN_USERNAME_LENGTH = 3
export const MAX_USERNAME_LENGTH = 20

const USERNAME_PATTERN = /^[a-z0-9_]+$/

export function isValidUsernameFormat(username: string): boolean {
  return (
    username.length >= MIN_USERNAME_LENGTH &&
    username.length <= MAX_USERNAME_LENGTH &&
    USERNAME_PATTERN.test(username)
  )
}

// Strips a leading "@" (the frontend's display convention) and surrounding
// whitespace. The contract itself never stores the "@" - only the
// normalized form below is ever hashed, registered, or resolved.
export function normalizeUsernameInput(input: string): string {
  const trimmed = input.trim()
  return trimmed.startsWith('@') ? trimmed.slice(1).trim() : trimmed
}

export type RecipientInputKind = 'address' | 'username' | 'empty'

export interface ParsedRecipientInput {
  kind: RecipientInputKind
  // Present only when kind === 'username': the normalized (no "@", trimmed)
  // username, ready to resolve on-chain. May still be format-invalid - that
  // is a separate check (isValidUsernameFormat), not this function's job.
  username?: string
}

// Decides how the Transfer form's recipient field should be interpreted. A
// leading "@" always means "resolve this as a username", never a literal
// address; anything else is left to the existing address validator.
export function parseRecipientInput(input: string): ParsedRecipientInput {
  const trimmed = input.trim()

  if (!trimmed) {
    return { kind: 'empty' }
  }

  if (trimmed.startsWith('@')) {
    return { kind: 'username', username: normalizeUsernameInput(trimmed) }
  }

  return { kind: 'address' }
}
