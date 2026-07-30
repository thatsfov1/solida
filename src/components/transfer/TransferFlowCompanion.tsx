import type { TransferFlowStep, TransferFlowStepState } from '../../utils/transferFlowSteps'
import { Panel, PanelTitle } from '../ui/Panel'
import { cx } from '../ui/classNames'

const NODE_BASE =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-mono transition-colors duration-200 motion-reduce:transition-none'

function nodeClass(state: TransferFlowStepState): string {
  if (state === 'complete') return cx(NODE_BASE, 'border-accent bg-accent text-white')
  if (state === 'active') return cx(NODE_BASE, 'border-accent text-accent bg-accent-bg')
  if (state === 'error') return cx(NODE_BASE, 'border-danger text-danger bg-transparent')
  return cx(NODE_BASE, 'border-border text-text bg-transparent')
}

function labelClass(state: TransferFlowStepState): string {
  if (state === 'complete') return 'text-text-h'
  if (state === 'active') return 'text-text-h font-medium'
  if (state === 'error') return 'text-danger font-medium'
  return 'text-text'
}

// Paired with a color/border change on every step, so state is never
// communicated by color alone.
function hintFor(state: TransferFlowStepState): string | undefined {
  if (state === 'complete') return 'Done'
  if (state === 'active') return 'Current step'
  if (state === 'error') return 'Needs attention'
  return undefined
}

function glyphFor(state: TransferFlowStepState, index: number): string {
  if (state === 'complete') return '✓'
  if (state === 'error') return '✕'
  return String(index + 1)
}

interface TransferFlowCompanionProps {
  steps: TransferFlowStep[]
}

// A genuinely state-aware companion, not decoration: every node reflects the
// same useTransferFormState/useStablecoinTransfer state the form on the left
// renders from - no separate progress model, no fake balances or hashes.
function TransferFlowCompanion({ steps }: TransferFlowCompanionProps) {
  return (
    <Panel wide>
      <PanelTitle>Transfer flow</PanelTitle>
      <ol className="flex flex-col gap-5" aria-label="Transfer progress">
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

      <div className="mt-6 pt-4 border-t border-border">
        <p className="text-[11px] uppercase tracking-[0.05em] text-text mb-2">Before sending</p>
        <ul className="flex flex-col gap-1.5 text-[12px] text-text list-disc list-inside">
          <li>Double-check the resolved address above.</li>
          <li>Transfers cannot be reversed once confirmed.</li>
          <li>This is Sepolia testnet - no real funds.</li>
        </ul>
      </div>
    </Panel>
  )
}

export default TransferFlowCompanion
