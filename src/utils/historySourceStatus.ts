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
