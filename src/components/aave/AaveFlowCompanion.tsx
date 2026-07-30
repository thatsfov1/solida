import type { AaveFlowStep } from '../../utils/aaveFlowSteps'
import type { AaveFormMode } from '../../hooks/useAaveFormState'
import { FlowStepList } from '../ui/FlowStepList'
import { Panel, PanelTitle } from '../ui/Panel'

interface AaveFlowCompanionProps {
  mode: AaveFormMode
  steps: AaveFlowStep[]
}

const SAFETY_COPY: Record<AaveFormMode, { title: string; items: string[] }> = {
  supply: {
    title: 'Before supplying',
    items: [
      'Review the asset and amount.',
      'Token approval lets Aave move only the approved amount.',
      'Aave activity here is on Sepolia testnet.',
    ],
  },
  withdraw: {
    title: 'Before withdrawing',
    items: [
      'Review the asset and amount.',
      'Withdrawing sends the underlying asset back to your wallet.',
      'Aave activity here is on Sepolia testnet.',
    ],
  },
}

// State-aware companion for the Supply/Withdraw form: every node reflects
// useAaveFormState's own allowance/supply/withdraw hook state - no separate
// progress model, no fake APY, hashes, or protocol data.
function AaveFlowCompanion({ mode, steps }: AaveFlowCompanionProps) {
  const safety = SAFETY_COPY[mode]

  return (
    <Panel wide>
      <PanelTitle>{mode === 'supply' ? 'Supply flow' : 'Withdraw flow'}</PanelTitle>
      <FlowStepList steps={steps} ariaLabel={mode === 'supply' ? 'Supply progress' : 'Withdraw progress'} />

      <div className="mt-6 pt-4 border-t border-border">
        <p className="text-[11px] uppercase tracking-[0.05em] text-text mb-2">{safety.title}</p>
        <ul className="flex flex-col gap-1.5 text-[12px] text-text list-disc list-inside">
          {safety.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}

export default AaveFlowCompanion
