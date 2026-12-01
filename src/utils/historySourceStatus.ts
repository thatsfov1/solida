export type SourceStatusLabel = 'ready' | 'loading' | 'unavailable' | 'error' | 'requires_configuration'

export interface SourceStatus {
  label: SourceStatusLabel
  text: string
}

// Pure mapping from useTransferHistory's own flags to a single display
// status - no new state, just a presentation-friendly summary of what the
// hook already reports.
export function deriveTransferSourceStatus(input: {
  missingApiKey: boolean
  isError: boolean
  isLoading: boolean
}): SourceStatus {
  if (input.missingApiKey) return { label: 'requires_configuration', text: 'Requires configuration' }
  if (input.isError) return { label: 'error', text: 'Error' }
  if (input.isLoading) return { label: 'loading', text: 'Loading' }
  return { label: 'ready', text: 'Ready' }
}

// Same idea for useAaveHistory. "Unavailable" (no subgraph configured) is a
// distinct, expected state from "error" (a configured subgraph that failed
// to answer) - they must never be conflated, since one is a benign
// limitation and the other is a real problem worth retrying.
export function deriveAaveSourceStatus(input: {
  isUnavailable: boolean
  isError: boolean
  isLoading: boolean
}): SourceStatus {
  if (input.isUnavailable) return { label: 'unavailable', text: 'Unavailable' }
  if (input.isError) return { label: 'error', text: 'Error' }
  if (input.isLoading) return { label: 'loading', text: 'Loading' }
  return { label: 'ready', text: 'Ready' }
}

const PROBLEM_LABELS: readonly SourceStatusLabel[] = ['error', 'unavailable', 'requires_configuration']

function hasProblem(status: SourceStatus): boolean {
  return PROBLEM_LABELS.includes(status.label)
}

function describeProblem(source: 'transfer' | 'Aave', status: SourceStatus): string {
  const name = source === 'transfer' ? 'transfer history' : 'Aave history'
  if (status.label === 'error') return `${name} failed to load`
  if (status.label === 'requires_configuration') return `${name} is not configured`
  return `${name} is unavailable`
}

export interface SourceHistoryState {
  status: SourceStatus
  // True when the source currently has rows to show (e.g. from an earlier
  // successful fetch). An error then means "could not refresh", not "nothing
  // loaded".
  hasData: boolean
}

type SourceProblem = 'none' | 'stale' | 'missing'

function classify({ status, hasData }: SourceHistoryState): SourceProblem {
  if (!hasProblem(status)) return 'none'
  // Only a failed fetch can leave previously loaded rows behind; "not
  // configured" / "unavailable" never had any.
  return status.label === 'error' && hasData ? 'stale' : 'missing'
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// A one-line warning for the History list when at least one source is in
// error / unavailable / requires_configuration, so a partial or outdated list
// is never mistaken for the complete history. Distinguishes:
// - "missing": the source failed/is unavailable and has no rows to show;
// - "stale": the source failed after rows were already loaded (failed
//   refetch or "Load more"), so those rows are still listed but may be
//   incomplete or outdated.
// Null when both sources are healthy (ready or still loading).
export function describeIncompleteHistory(
  transfer: SourceHistoryState,
  aave: SourceHistoryState,
): string | null {
  const transferProblem = classify(transfer)
  const aaveProblem = classify(aave)

  if (transferProblem === 'none' && aaveProblem === 'none') return null

  if (transferProblem === 'stale' && aaveProblem === 'stale') {
    return 'Transfer and Aave history could not be refreshed - showing previously loaded activity, which may be incomplete.'
  }

  const transferStale =
    'Transfer history could not be refreshed - showing previously loaded transfers, which may be incomplete.'
  const aaveStale =
    'Aave history could not be refreshed - showing previously loaded Aave operations, which may be incomplete.'

  if (transferProblem === 'stale') {
    return aaveProblem === 'missing'
      ? `${transferStale} ${capitalize(describeProblem('Aave', aave.status))}.`
      : transferStale
  }
  if (aaveProblem === 'stale') {
    return transferProblem === 'missing'
      ? `${aaveStale} ${capitalize(describeProblem('transfer', transfer.status))}.`
      : aaveStale
  }

  if (transferProblem === 'missing' && aaveProblem === 'missing') {
    return `No history can be shown - ${describeProblem('transfer', transfer.status)} and ${describeProblem('Aave', aave.status)}.`
  }
  if (transferProblem === 'missing') {
    return `Showing Aave operations only - ${describeProblem('transfer', transfer.status)}.`
  }
  return `Showing transfers only - ${describeProblem('Aave', aave.status)}.`
}
