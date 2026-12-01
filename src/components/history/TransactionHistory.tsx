import type { UseTransactionHistoryResult } from '../../hooks/useTransactionHistory'
import { formatRelativeTime } from '../../utils/formatRelativeTime'
import { formatSignedByOperation } from '../../utils/signedAmount'
import { shortenHash } from '../../utils/shortenHash'
import {
  deriveAaveSourceStatus,
  deriveTransferSourceStatus,
  describeIncompleteHistory,
  type SourceStatus,
} from '../../utils/historySourceStatus'
import { filterIncludesTransfers, filterTransactions, type HistoryFilter } from '../../utils/transactionFilter'
import type { HistoryOperation } from '../../types/transaction'
import CopyButton from '../ui/CopyButton'
import { Panel, PanelMessage } from '../ui/Panel'
import { BTN_GHOST, cx, btnToggleClass } from '../ui/classNames'

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'All activity' },
  { value: 'transfers', label: 'Transfers' },
  { value: 'staking', label: 'Staking' },
]

const OPERATION_META: Record<HistoryOperation, { label: string; glyph: string; isAave: boolean }> = {
  incoming: { label: 'Received', glyph: '↓', isAave: false },
  outgoing: { label: 'Sent', glyph: '↑', isAave: false },
  supply: { label: 'Aave supply', glyph: '↑', isAave: true },
  withdraw: { label: 'Aave withdrawal', glyph: '↓', isAave: true },
}

const OPERATION_BADGE = 'inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.04em] py-0.5 px-2 rounded-full border shrink-0'
const OPERATION_BADGE_TRANSFER = 'border-border text-text bg-bg'
const OPERATION_BADGE_AAVE = 'border-accent-border text-accent bg-accent-bg'

const STATUS_CHIP_BASE = 'inline-flex items-center text-[11px] uppercase tracking-[0.04em] py-0.5 px-2 rounded-full border shrink-0'

function statusChipClass(status: SourceStatus): string {
  if (status.label === 'ready') return cx(STATUS_CHIP_BASE, 'border-border text-text bg-bg')
  if (status.label === 'loading') return cx(STATUS_CHIP_BASE, 'border-accent-border text-accent bg-accent-bg')
  if (status.label === 'error') return cx(STATUS_CHIP_BASE, 'border-danger text-danger bg-transparent')
  if (status.label === 'requires_configuration') return cx(STATUS_CHIP_BASE, 'border-warning/40 text-warning bg-warning-bg')
  // unavailable: a benign, expected limitation - kept as quiet as "ready".
  return cx(STATUS_CHIP_BASE, 'border-border text-text bg-bg')
}

// Assumes the caller (HistoryPage) already confirmed the wallet is
// connected on Sepolia. Purely presentational: all state lives in
// useTransactionHistory, shared with HistoryCompanion.
function TransactionHistory({ filter, setFilter, transactions, combined, transfer, aave }: UseTransactionHistoryResult) {
  const isLoading = transfer.isLoading || (!aave.isUnavailable && aave.isLoading)
  const transferStatus = deriveTransferSourceStatus(transfer)
  const aaveStatus = deriveAaveSourceStatus(aave)
  const incompleteMessage = describeIncompleteHistory(
    { status: transferStatus, hasData: transfer.transactions.length > 0 },
    { status: aaveStatus, hasData: aave.transactions.length > 0 },
  )

  return (
    <Panel wide>
      <div className="flex flex-col gap-2">
        <p className="text-[11px] uppercase tracking-[0.05em] text-text">Data sources</p>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-3 text-[13px]">
            <span className="text-text-h">
              Transfers <span className="text-[11px] text-text">· Etherscan</span>
            </span>
            <div className="flex items-center gap-2">
              <span className={statusChipClass(transferStatus)}>{transferStatus.text}</span>
              {transferStatus.label === 'error' && (
                <button type="button" className={BTN_GHOST} onClick={transfer.refetch}>
                  Retry
                </button>
              )}
            </div>
          </div>
          {transferStatus.label === 'error' && (
            <p className="text-[11px] text-danger" role="alert">
              {transfer.errorMessage ?? 'Could not load transfer history.'}
            </p>
          )}
          {transfer.missingApiKey && (
            <p className="text-[11px] text-text">
              Set VITE_ETHERSCAN_API_KEY in .env (see .env.example) to enable transfer history.
            </p>
          )}

          <div className="flex items-center justify-between gap-3 text-[13px]">
            <span className="text-text-h">
              Aave activity <span className="text-[11px] text-text">· Subgraph</span>
            </span>
            <div className="flex items-center gap-2">
              <span className={statusChipClass(aaveStatus)}>{aaveStatus.text}</span>
              {aaveStatus.label === 'error' && (
                <button type="button" className={BTN_GHOST} onClick={aave.refetch}>
                  Retry
                </button>
              )}
            </div>
          </div>
          {aaveStatus.label === 'error' && (
            <p className="text-[11px] text-danger" role="alert">
              {aave.errorMessage ?? 'Could not load Aave staking history.'}
            </p>
          )}
          {aave.isUnavailable && (
            <p className="text-[11px] text-text">
              Aave history requires a configured Sepolia subgraph. Live wallet and aToken balances
              are unaffected.
            </p>
          )}
        </div>
      </div>

      <div className="flex gap-2 max-w-[520px] mt-5 mb-4" role="group" aria-label="Filter transactions">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={cx(btnToggleClass(filter === option.value), 'whitespace-nowrap px-2 sm:px-3.5')}
            aria-pressed={filter === option.value}
            onClick={() => setFilter(option.value)}
          >
            {option.label} <span className="opacity-70">{filterTransactions(combined, option.value).length}</span>
          </button>
        ))}
      </div>

      {incompleteMessage && (
        <p className="mb-3 text-[12px] text-warning" role="status">
          {incompleteMessage}
        </p>
      )}

      <div aria-live="polite">
        {isLoading && transactions.length === 0 ? (
          <PanelMessage>Loading transaction history…</PanelMessage>
        ) : transactions.length === 0 ? (
          <PanelMessage>
            {incompleteMessage
              ? 'No transactions to show from the sources that are available.'
              : 'No transactions found.'}
          </PanelMessage>
        ) : (
          <ul className="flex flex-col">
            {transactions.map((tx) => {
              const meta = OPERATION_META[tx.operation]
              return (
                <li
                  key={tx.id}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4 border-b border-border last:border-b-0"
                >
                  <div className="flex items-center gap-3">
                    <span className={cx(OPERATION_BADGE, meta.isAave ? OPERATION_BADGE_AAVE : OPERATION_BADGE_TRANSFER)}>
                      <span aria-hidden="true">{meta.glyph}</span>
                      {meta.label}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-semibold text-text-h">{tx.tokenSymbol}</span>
                      <span className="text-[11px] text-text">{formatRelativeTime(tx.timestamp)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-mono text-lg text-text-h">{formatSignedByOperation(tx)}</span>
                    <span className="inline-flex items-center gap-1.5">
                      <a
                        href={tx.explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`View transaction ${tx.hash} on Sepolia Etherscan (opens in a new tab)`}
                      >
                        {shortenHash(tx.hash)}
                      </a>
                      <CopyButton value={tx.hash} label="transaction hash" />
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {transfer.hasMore && filterIncludesTransfers(filter) && (
        <button
          type="button"
          className={cx(BTN_GHOST, 'mt-4')}
          onClick={transfer.fetchMore}
          disabled={transfer.isFetchingMore}
          aria-live="polite"
        >
          {transfer.isFetchingMore ? 'Loading…' : 'Load more'}
        </button>
      )}
    </Panel>
  )
}

export default TransactionHistory
