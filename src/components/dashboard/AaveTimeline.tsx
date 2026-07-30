import { useMemo } from 'react'
import { aaveHistoryLimit } from '../../config/history'
import type { HistoryTransaction } from '../../types/transaction'
import { sortAndDedupe } from '../../utils/combineTransactions'
import { formatRelativeTime } from '../../utils/formatRelativeTime'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import { Panel, PanelTitle, PanelMessage } from '../ui/Panel'
import { BTN_GHOST, NOTE, cx } from '../ui/classNames'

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
    <Panel wide>
      <PanelTitle>Supply / Withdraw Timeline</PanelTitle>

      {isUnavailable ? (
        <PanelMessage variant="warning">
          Aave supply/withdraw history is unavailable: no Sepolia subgraph is configured. Wallet and
          aToken balances above are unaffected.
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
          {isLoading && sortedEvents.length === 0 ? (
            <PanelMessage>Loading Aave history…</PanelMessage>
          ) : sortedEvents.length === 0 ? (
            <PanelMessage>No supply or withdraw activity yet.</PanelMessage>
          ) : (
            <ul className="list-none m-0 p-0 flex flex-col gap-2.5">
              {sortedEvents.map((event) => (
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
            <p className={NOTE}>
              Showing only the most recent {aaveHistoryLimit} supply and withdraw events (combined
              across all reserves). Older activity may not be included.
            </p>
          )}
        </>
      )}
    </Panel>
  )
}

export default AaveTimeline
