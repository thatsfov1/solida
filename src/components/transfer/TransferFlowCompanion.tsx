import type { TransferFlowStep } from '../../utils/transferFlowSteps'
import { FlowStepList } from '../ui/FlowStepList'
import { Panel, PanelTitle } from '../ui/Panel'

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
      <FlowStepList steps={steps} ariaLabel="Transfer progress" />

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
