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

// A one-line warning for the History list when at least one source is in
// error / unavailable / requires_configuration, so a partial list is never
// mistaken for the complete history. Null when both sources are healthy
// (ready or still loading).
export function describeIncompleteHistory(transfer: SourceStatus, aave: SourceStatus): string | null {
  const transferBad = hasProblem(transfer)
  const aaveBad = hasProblem(aave)

  if (transferBad && aaveBad) {
    return `No history can be shown - ${describeProblem('transfer', transfer)} and ${describeProblem('Aave', aave)}.`
  }
  if (transferBad) return `Showing Aave operations only - ${describeProblem('transfer', transfer)}.`
  if (aaveBad) return `Showing transfers only - ${describeProblem('Aave', aave)}.`
  return null
}
