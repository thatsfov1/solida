import { useMemo } from 'react'
import { aaveHistoryLimit } from '../../config/history'
import type { HistoryTransaction } from '../../types/transaction'
import { sortAndDedupe } from '../../utils/combineTransactions'
import { formatRelativeTime } from '../../utils/formatRelativeTime'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import '../ui/Panel.css'
import './Dashboard.css'

interface AaveTimelineProps {
  events: HistoryTransaction[]
  isLoading: boolean
  isError: boolean
  errorMessage: string | undefined
  isUnavailable: boolean
  possiblyTruncated: boolean
  refetch: () => void
}

function AaveTimeline({
  events,
  isLoading,
  isError,
  errorMessage,
  isUnavailable,
  possiblyTruncated,
  refetch,
}: AaveTimelineProps) {
  const sortedEvents = useMemo(() => sortAndDedupe(events), [events])

  return (
    <section className="panel panel--wide">
      <h2 className="panel-title">Supply / Withdraw Timeline</h2>

      {isUnavailable ? (
        <p className="panel-message panel-message--warning">
          Aave supply/withdraw history is unavailable: no Sepolia subgraph is configured. Wallet and
          aToken balances above are unaffected.
        </p>
      ) : (
        isError && (
          <p className="panel-message panel-message--error">
            {errorMessage ?? 'Could not load Aave history.'}{' '}
            <button type="button" className="btn--ghost" onClick={refetch}>
              Retry
            </button>
          </p>
        )
      )}

      {!isUnavailable && !isError && (
        <>
          {isLoading && sortedEvents.length === 0 ? (
            <p className="panel-message">Loading Aave history…</p>
          ) : sortedEvents.length === 0 ? (
            <p className="panel-message">No supply or withdraw activity yet.</p>
          ) : (
            <ul className="dashboard-timeline">
              {sortedEvents.map((event) => (
                <li key={event.id} className="dashboard-timeline-row">
                  <div className="dashboard-timeline-main">
                    <span
                      className={
                        event.operation === 'supply'
                          ? 'dashboard-timeline-operation dashboard-timeline-operation--supply'
                          : 'dashboard-timeline-operation'
                      }
                    >
                      {event.operation === 'supply' ? 'Supply' : 'Withdraw'} {event.tokenSymbol}
                    </span>
                    <span className="dashboard-timeline-meta">{formatRelativeTime(event.timestamp)}</span>
                  </div>
                  <div className="dashboard-timeline-side">
                    <span>{formatTokenAmount(event.amountRaw, event.amountDecimals)}</span>
                    <a
                      href={event.explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="dashboard-timeline-meta"
                      aria-label={`View ${event.operation} transaction on Sepolia Etherscan (opens in a new tab)`}
                    >
                      View tx
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {possiblyTruncated && (
            <p className="note">
              Showing only the most recent {aaveHistoryLimit} supply and withdraw events (combined
              across all reserves). Older activity may not be included.
            </p>
          )}
        </>
      )}
    </section>
  )
}

export default AaveTimeline
