import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { HistoryTransaction } from '../../types/transaction'
import { sortAndDedupe } from '../../utils/combineTransactions'
import { formatRelativeTime } from '../../utils/formatRelativeTime'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import { Panel, PanelTitle, PanelMessage } from '../ui/Panel'
import { BTN_GHOST, BTN_OUTLINE, cx } from '../ui/classNames'

// A deliberately small excerpt, not the full timeline - the History page is
// the place for that. Keeps the dashboard's secondary column compact.
const RECENT_ACTIVITY_LIMIT = 5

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
  const recentEvents = useMemo(() => sortAndDedupe(events).slice(0, RECENT_ACTIVITY_LIMIT), [events])

  return (
    <Panel wide>
      <PanelTitle>Recent Aave Activity</PanelTitle>

      {isUnavailable ? (
        <PanelMessage variant="warning">
          No Sepolia subgraph is configured for Aave history. Wallet and aToken balances above are
          unaffected.
        </PanelMessage>
      ) : (
        isError && (
          <PanelMessage variant="error">
            {errorMessage ?? 'Could not load Aave history.'}{' '}
            <button type="button" className={BTN_GHOST} onClick={refetch}>
              Retry
            </button>
          </PanelMessage>
        )
      )}

      {!isUnavailable && !isError && (
        <>
          {isLoading && recentEvents.length === 0 ? (
            <PanelMessage>Loading Aave history…</PanelMessage>
          ) : recentEvents.length === 0 ? (
            <PanelMessage>No supply or withdraw activity yet.</PanelMessage>
          ) : (
            <ul className="list-none m-0 p-0 flex flex-col gap-2.5">
              {recentEvents.map((event) => (
                <li
                  key={event.id}
                  className="flex items-baseline justify-between gap-3 pb-2.5 border-b border-border text-[13px] last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className={cx('text-text-h', event.operation === 'supply' && 'text-accent')}>
                      {event.operation === 'supply' ? 'Supply' : 'Withdraw'} {event.tokenSymbol}
                    </span>
                    <span className="text-[11px] text-text">{formatRelativeTime(event.timestamp)}</span>
                  </div>
                  <div className="flex flex-col items-end gap-0.5 font-mono">
                    <span>{formatTokenAmount(event.amountRaw, event.amountDecimals)}</span>
                    <a
                      href={event.explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-text"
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
            <p className="mt-3 text-[11px] text-text">
              Source history may be truncated - some older activity could be missing.
            </p>
          )}
        </>
      )}

      <Link to="/history" className={cx(BTN_OUTLINE, 'mt-4 w-full text-center')}>
        View full history
      </Link>
    </Panel>
  )
}

export default AaveTimeline
