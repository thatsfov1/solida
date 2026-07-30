import type { HistoryFilter } from '../../utils/transactionFilter'
import { Panel, PanelTitle } from '../ui/Panel'
import { HINT } from '../ui/classNames'

const FILTER_EXPLANATION: Record<HistoryFilter, string> = {
  all: 'Showing every transfer and Aave operation for this wallet.',
  transfers: 'Showing only ERC-20 stablecoin transfers.',
  staking: 'Showing only Aave supply and withdrawal activity.',
}

interface HistoryCompanionProps {
  filter: HistoryFilter
}

// A compact companion, not a second status area - the "Data sources" chips
// live in the main list; this explains the current filter and how activity
// gets here at all, so the desktop layout doesn't leave the right column
// empty.
function HistoryCompanion({ filter }: HistoryCompanionProps) {
  return (
    <Panel wide>
      <PanelTitle>About this activity</PanelTitle>
      <p className={HINT}>{FILTER_EXPLANATION[filter]}</p>

      <div className="mt-4 pt-4 border-t border-border">
        <p className="text-[11px] uppercase tracking-[0.05em] text-text mb-2">How activity is collected</p>
        <ul className="flex flex-col gap-1.5 text-[12px] text-text list-disc list-inside">
          <li>ERC-20 transfers are read from Etherscan.</li>
          <li>Aave operations come from a configured Sepolia subgraph.</li>
          <li>Explorer links open on Sepolia Etherscan.</li>
        </ul>
      </div>

      <div className="mt-4 pt-4 border-t border-border">
        <p className="text-[11px] uppercase tracking-[0.05em] text-text mb-2">Good to know</p>
        <ul className="flex flex-col gap-1.5 text-[12px] text-text list-disc list-inside">
          <li>Transaction records are public on-chain.</li>
          <li>Data sources may take time to index new activity.</li>
          <li>This is Sepolia testnet - no real value.</li>
        </ul>
      </div>
    </Panel>
  )
}

export default HistoryCompanion
