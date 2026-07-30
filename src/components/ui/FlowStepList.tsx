import { cx } from './classNames'

export type FlowStepState = 'pending' | 'active' | 'complete' | 'error'

export interface FlowStepItem {
  id: string
  label: string
  state: FlowStepState
}

const NODE_BASE =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-mono transition-colors duration-200 motion-reduce:transition-none'

function nodeClass(state: FlowStepState): string {
  if (state === 'complete') return cx(NODE_BASE, 'border-accent bg-accent text-white')
  if (state === 'active') return cx(NODE_BASE, 'border-accent text-accent bg-accent-bg')
  if (state === 'error') return cx(NODE_BASE, 'border-danger text-danger bg-transparent')
  return cx(NODE_BASE, 'border-border text-text bg-transparent')
}

function labelClass(state: FlowStepState): string {
  if (state === 'complete') return 'text-text-h'
  if (state === 'active') return 'text-text-h font-medium'
  if (state === 'error') return 'text-danger font-medium'
  return 'text-text'
}

// Paired with a color/border change on every step, so state is never
// communicated by color alone.
function hintFor(state: FlowStepState): string | undefined {
  if (state === 'complete') return 'Done'
  if (state === 'active') return 'Current step'
  if (state === 'error') return 'Needs attention'
  return undefined
}

function glyphFor(state: FlowStepState, index: number): string {
  if (state === 'complete') return '✓'
  if (state === 'error') return '✕'
  return String(index + 1)
}

interface FlowStepListProps {
  steps: FlowStepItem[]
  ariaLabel: string
}

// Shared visual for any linear transaction-lifecycle display (Transfer,
// Aave supply/withdraw): a connected list of nodes, each backed by real text
// (label + state hint), never color alone.
export function FlowStepList({ steps, ariaLabel }: FlowStepListProps) {
  return (
    <ol className="flex flex-col gap-5" aria-label={ariaLabel}>
      {steps.map((step, index) => (
        <li key={step.id} className="relative flex gap-3">
          {index < steps.length - 1 && (
            <span aria-hidden="true" className="absolute left-3 top-6 bottom-[-20px] w-px bg-border" />
          )}
          <span aria-hidden="true" className={nodeClass(step.state)}>
            {glyphFor(step.state, index)}
          </span>
          <div className="flex flex-col gap-0.5 pt-0.5">
            <span
              className={cx(
                'text-[13px] transition-colors duration-200 motion-reduce:transition-none',
                labelClass(step.state),
              )}
            >
              {step.label}
            </span>
            {hintFor(step.state) && <span className="text-[11px] text-text">{hintFor(step.state)}</span>}
          </div>
        </li>
      ))}
    </ol>
  )
}
