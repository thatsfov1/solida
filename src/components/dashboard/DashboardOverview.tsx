import type { NominalAggregate } from '../../utils/dashboardAggregate'
import type { DashboardNominalSummary } from '../../utils/dashboardAggregate'
import { formatNominalAmount } from '../../utils/dashboardAggregate'
import { Panel } from '../ui/Panel'
import { cx } from '../ui/classNames'

interface SummaryCardProps {
  label: string
  aggregate: NominalAggregate
  // True while the underlying query is still in flight - shows a skeleton
  // instead of prematurely rendering `aggregate`'s "unavailable" reason.
  isLoading: boolean
  // Short, non-technical unavailable copy for this specific card. The full
  // reason (aggregate.reason) is still surfaced verbatim in the Token
  // Positions section and the Data quality disclosure - this hero card only
  // needs enough text to be honest without overwhelming the summary.
  unavailableTitle: string
  unavailableHint: string
}

const CARD = 'flex flex-col gap-1.5 py-4 px-4 sm:py-5 sm:px-5 border border-border rounded-lg bg-bg'
const CARD_LABEL = 'text-[11px] uppercase tracking-[0.05em] text-text'
const CARD_VALUE = 'font-mono text-3xl sm:text-4xl text-text-h leading-tight'

function SummaryCard({ label, aggregate, isLoading, unavailableTitle, unavailableHint }: SummaryCardProps) {
  const showSkeleton = isLoading && aggregate.status === 'unavailable'

  return (
    <div className={CARD}>
      <span className={CARD_LABEL}>{label}</span>
      {showSkeleton ? (
        <>
          <span
            className="block h-9 w-36 max-w-full rounded skeleton-gradient motion-safe:animate-[overview-skeleton-shimmer_1.4s_ease-in-out_infinite]"
            aria-hidden="true"
          />
          <span className="sr-only">Loading {label}…</span>
        </>
      ) : aggregate.status === 'available' ? (
        <span className={cx(CARD_VALUE, aggregate.amountRaw < 0n && 'text-danger')}>
          {formatNominalAmount(aggregate.amountRaw)}
        </span>
      ) : (
        <div>
          <span className="text-lg text-text-h">{unavailableTitle}</span>
          <p className="mt-0.5 text-[11px] text-text">{unavailableHint}</p>
        </div>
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <SummaryCard
          label="Wallet balance (nominal)"
          aggregate={summary.walletNominal}
          isLoading={isBalancesLoading}
          unavailableTitle="Unavailable"
          unavailableHint={summary.walletNominal.status === 'unavailable' ? summary.walletNominal.reason : ''}
        />
        <SummaryCard
          label="Supplied to Aave (nominal)"
          aggregate={summary.suppliedNominal}
          isLoading={isBalancesLoading}
          unavailableTitle="Unavailable"
          unavailableHint={summary.suppliedNominal.status === 'unavailable' ? summary.suppliedNominal.reason : ''}
        />
        <SummaryCard
          label="Estimated yield (nominal)"
          aggregate={summary.yieldNominal}
          isLoading={isBalancesLoading || isHistoryLoading}
          unavailableTitle="Yield unavailable"
          unavailableHint="Requires complete Aave history"
        />
      </div>
      <p className="mt-3 text-[11px] text-text">
        Nominal totals assume each stablecoin holds its $1 peg - this app has no live price feed, so
        these are not real-time market valuations.
      </p>
    </Panel>
  )
}

export default DashboardOverview
