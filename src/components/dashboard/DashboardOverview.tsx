import type { NominalAggregate } from '../../utils/dashboardAggregate'
import type { DashboardNominalSummary } from '../../utils/dashboardAggregate'
import { NOMINAL_DECIMALS } from '../../utils/dashboardAggregate'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import { Panel, PanelTitle } from '../ui/Panel'
import { HINT, NOTE, cx } from '../ui/classNames'

function formatNominal(amountRaw: bigint): string {
  const isNegative = amountRaw < 0n
  const magnitude = isNegative ? -amountRaw : amountRaw
  return `${isNegative ? '-' : ''}$${formatTokenAmount(magnitude, NOMINAL_DECIMALS, 2)}`
}

interface OverviewCardProps {
  label: string
  aggregate: NominalAggregate
  // True while the underlying query is still in flight - shows a skeleton
  // instead of prematurely rendering `aggregate`'s "unavailable" reason.
  isLoading: boolean
}

const OVERVIEW_CARD = 'flex flex-col gap-1 py-3.5 px-4 border border-border rounded-lg bg-bg'
const OVERVIEW_CARD_LABEL = 'text-[11px] uppercase tracking-[0.05em] text-text'
const OVERVIEW_CARD_VALUE = 'font-mono text-xl text-text-h'

function OverviewCard({ label, aggregate, isLoading }: OverviewCardProps) {
  if (isLoading && aggregate.status === 'unavailable') {
    return (
      <div className={OVERVIEW_CARD}>
        <span className={OVERVIEW_CARD_LABEL}>{label}</span>
        <span
          className="block w-[70%] h-5 rounded skeleton-gradient motion-safe:animate-[overview-skeleton-shimmer_1.4s_ease-in-out_infinite]"
          aria-hidden="true"
        />
        <span className="sr-only">Loading {label}…</span>
      </div>
    )
  }

  return (
    <div className={OVERVIEW_CARD}>
      <span className={OVERVIEW_CARD_LABEL}>{label}</span>
      {aggregate.status === 'available' ? (
        <span className={cx(OVERVIEW_CARD_VALUE, aggregate.amountRaw < 0n && 'text-danger')}>
          {formatNominal(aggregate.amountRaw)}
        </span>
      ) : (
        <>
          <span className="text-sm text-text">Unavailable</span>
          <span className="text-[11px] text-text">{aggregate.reason}</span>
        </>
      )}
    </div>
  )
}

interface DashboardOverviewProps {
  summary: DashboardNominalSummary
  isBalancesLoading: boolean
  isHistoryLoading: boolean
}

function DashboardOverview({ summary, isBalancesLoading, isHistoryLoading }: DashboardOverviewProps) {
  return (
    <Panel wide>
      <PanelTitle>Overview</PanelTitle>
      <p className={HINT}>
        Nominal totals assume each stablecoin holds its $1 peg - this app has no live price feed, so
        these are not real-time market valuations.
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3 my-4">
        <OverviewCard label="Wallet (nominal)" aggregate={summary.walletNominal} isLoading={isBalancesLoading} />
        <OverviewCard
          label="Supplied to Aave (nominal)"
          aggregate={summary.suppliedNominal}
          isLoading={isBalancesLoading}
        />
        <OverviewCard
          label="Estimated yield (nominal)"
          aggregate={summary.yieldNominal}
          isLoading={isBalancesLoading || isHistoryLoading}
        />
      </div>
      <p className={NOTE}>
        Estimated yield is current aToken balance minus net principal from verified supply/withdraw
        events - an estimate, not a guarantee. An aToken transfer outside of supply/withdraw, or
        incomplete indexer history, can make it inaccurate; it is marked unavailable rather than
        guessed whenever that can&apos;t be ruled out.
      </p>
    </Panel>
  )
}

export default DashboardOverview
