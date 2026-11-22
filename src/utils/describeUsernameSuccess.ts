import type { UsernameActionType } from '../hooks/useUsernameRegistry'

export interface UsernameSuccessContext {
  action: UsernameActionType
  // Usernames as they were when the action was submitted (no "@"); the
  // on-chain state is refetched after confirmation, so they can't be read back.
  previous: string | undefined
  next: string | undefined
}

export interface UsernameSuccessMessage {
  title: string
  description: string
}

// Success text for a confirmed register / change / release: says which
// username moved to which, and what the user can do with it now.
export function describeUsernameSuccess({ action, previous, next }: UsernameSuccessContext): UsernameSuccessMessage {
  if (action === 'register') {
    const name = next ? `@${next}` : 'your username'
    return {
      title: next ? `Username @${next} registered` : 'Username registered',
      description: `People can now send tokens to you by typing ${name} on the Transfer page. You can change or release it any time from this panel.`,
    }
  }

  if (action === 'change') {
    const from = previous ? `@${previous}` : 'your old username'
    const to = next ? `@${next}` : 'your new username'
    return {
      title: `Username changed from ${from} to ${to}`,
      description: `Transfers to ${to} now reach this wallet. ${previous ? from : 'The old username'} is free again for anyone to register.`,
    }
  }

  const name = previous ? `@${previous}` : 'Your username'
  return {
    title: previous ? `Username @${previous} released` : 'Username released',
    description: `${name} is free for anyone to register. You have no username now, so people can only send to your address. You can register a new one any time.`,
  }
}
