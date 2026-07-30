import { useConnection } from 'wagmi'
import { historyChainId } from '../../config/history'
import { useTransactionHistory } from '../../hooks/useTransactionHistory'
import { formatRelativeTime } from '../../utils/formatRelativeTime'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import { shortenHash } from '../../utils/shortenHash'
import { isWrongNetwork as checkWrongNetwork } from '../../utils/networkGuard'
import type { HistoryFilter } from '../../utils/transactionFilter'
import type { HistoryOperation } from '../../types/transaction'
import CopyButton from '../ui/CopyButton'
import { Panel, PanelTitle, PanelMessage } from '../ui/Panel'
import {
  AMOUNT,
  BTN_GHOST,
  BTN_ROW,
  TABLE,
  TABLE_SCROLL,
  TABLE_TD,
  TABLE_TH,
  TABLE_TR_LAST,
  btnToggleClass,
} from '../ui/classNames'

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'transfers', label: 'Transfers' },
  { value: 'staking', label: 'Staking' },
]

const OPERATION_LABEL: Record<HistoryOperation, string> = {
  incoming: 'Incoming',
  outgoing: 'Outgoing',
  supply: 'Supply',
  withdraw: 'Withdraw',
}

function TransactionHistory() {
  const { isConnected, chainId } = useConnection()
  const { filter, setFilter, transactions, transfer, aave } = useTransactionHistory()

  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, historyChainId)

  if (!isConnected) {
    return (
      <Panel wide>
        <PanelMessage>Connect your wallet to view transaction history.</PanelMessage>
      </Panel>
    )
  }

  if (isWrongNetwork) {
    return (
      <Panel wide>
        <PanelMessage variant="warning">
          Transaction history is only available on Sepolia (chain {historyChainId}). Switch
          networks to view it.
        </PanelMessage>
      </Panel>
    )
  }

  const isLoading = transfer.isLoading || (!aave.isUnavailable && aave.isLoading)

  return (
    <Panel>
      <PanelTitle>Transaction History</PanelTitle>

      <div className={BTN_ROW} role="group" aria-label="Filter transactions">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={btnToggleClass(filter === option.value)}
            aria-pressed={filter === option.value}
            onClick={() => setFilter(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {transfer.missingApiKey && (
        <PanelMessage variant="warning">
          Transfer history needs an Etherscan API key. Set VITE_ETHERSCAN_API_KEY in .env (see
          .env.example) to enable it.
        </PanelMessage>
      )}

      {transfer.isError && (
        <PanelMessage variant="error">
          {transfer.errorMessage ?? 'Could not load transfer history.'}{' '}
          <button type="button" className={BTN_GHOST} onClick={transfer.refetch}>
            Retry
          </button>
        </PanelMessage>
      )}

      {aave.isUnavailable ? (
        <PanelMessage variant="warning">
          Aave staking history is unavailable: no Sepolia subgraph is configured. Transfer history
          above is unaffected.
        </PanelMessage>
      ) : (
        aave.isError && (
          <PanelMessage variant="error">
            {aave.errorMessage ?? 'Could not load Aave staking history.'}{' '}
            <button type="button" className={BTN_GHOST} onClick={aave.refetch}>
              Retry
            </button>
          </PanelMessage>
        )
      )}

      {isLoading && transactions.length === 0 ? (
        <PanelMessage>Loading transaction history…</PanelMessage>
      ) : transactions.length === 0 ? (
        <PanelMessage>No transactions found.</PanelMessage>
      ) : (
        <div className={TABLE_SCROLL}>
          <table className={TABLE}>
            <thead>
              <tr>
                <th scope="col" className={TABLE_TH}>
                  Type
                </th>
                <th scope="col" className={TABLE_TH}>
                  Token
                </th>
                <th scope="col" className={TABLE_TH}>
                  Amount
                </th>
                <th scope="col" className={TABLE_TH}>
                  Time
                </th>
                <th scope="col" className={TABLE_TH}>
                  Tx
                </th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.id} className={TABLE_TR_LAST}>
                  <td className={TABLE_TD}>{OPERATION_LABEL[tx.operation]}</td>
                  <td className={TABLE_TD}>{tx.tokenSymbol}</td>
                  <td className={`${TABLE_TD} ${AMOUNT}`}>{formatTokenAmount(tx.amountRaw, tx.amountDecimals)}</td>
                  <td className={TABLE_TD}>
                    <span className="text-[11px] text-text">{formatRelativeTime(tx.timestamp)}</span>
                  </td>
                  <td className={TABLE_TD}>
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {transfer.hasMore && (
        <button
          type="button"
          className={BTN_GHOST}
          onClick={transfer.fetchMore}
          disabled={transfer.isFetchingMore}
        >
          {transfer.isFetchingMore ? 'Loading…' : 'Load more'}
        </button>
      )}
    </Panel>
  )
}

export default TransactionHistory
