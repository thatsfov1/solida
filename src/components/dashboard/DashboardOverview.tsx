import type { NominalAggregate } from '../../utils/dashboardAggregate'
import type { DashboardNominalSummary } from '../../utils/dashboardAggregate'
import { NOMINAL_DECIMALS } from '../../utils/dashboardAggregate'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import '../ui/Panel.css'
import './DashboardOverview.css'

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

function OverviewCard({ label, aggregate, isLoading }: OverviewCardProps) {
  if (isLoading && aggregate.status === 'unavailable') {
    return (
      <div className="overview-card">
        <span className="overview-card-label">{label}</span>
        <span className="overview-card-skeleton" aria-hidden="true" />
        <span className="sr-only">Loading {label}…</span>
      </div>
    )
  }

  return (
    <div className="overview-card">
      <span className="overview-card-label">{label}</span>
      {aggregate.status === 'available' ? (
        <span
          className={
            aggregate.amountRaw < 0n
              ? 'overview-card-value overview-card-value--negative'
              : 'overview-card-value overview-card-value--positive'
          }
        >
          {formatNominal(aggregate.amountRaw)}
        </span>
      ) : (
        <>
          <span className="overview-card-value overview-card-value--unavailable">Unavailable</span>
          <span className="overview-card-reason">{aggregate.reason}</span>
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
    <section className="panel panel--wide">
      <h2 className="panel-title">Overview</h2>
      <p className="hint">
        Nominal totals assume each stablecoin holds its $1 peg - this app has no live price feed, so
        these are not real-time market valuations.
      </p>
      <div className="overview-cards">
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
      <p className="note">
        Estimated yield is current aToken balance minus net principal from verified supply/withdraw
        events - an estimate, not a guarantee. An aToken transfer outside of supply/withdraw, or
        incomplete indexer history, can make it inaccurate; it is marked unavailable rather than
        guessed whenever that can&apos;t be ruled out.
      </p>
    </section>
  )
}

export default DashboardOverview
