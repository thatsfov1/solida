import { useState } from 'react'
import { useConnection } from 'wagmi'
import { historyChainId } from '../../config/history'
import { useTransactionHistory } from '../../hooks/useTransactionHistory'
import { formatRelativeTime } from '../../utils/formatRelativeTime'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import { shortenHash } from '../../utils/shortenHash'
import { isWrongNetwork as checkWrongNetwork } from '../../utils/networkGuard'
import type { HistoryFilter } from '../../utils/transactionFilter'
import type { HistoryOperation } from '../../types/transaction'
import '../ui/Panel.css'
import './TransactionHistory.css'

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
  const [copiedHash, setCopiedHash] = useState<string | null>(null)

  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, historyChainId)

  if (!isConnected) {
    return (
      <section className="panel panel--wide">
        <p className="panel-message">Connect your wallet to view transaction history.</p>
      </section>
    )
  }

  if (isWrongNetwork) {
    return (
      <section className="panel panel--wide">
        <p className="panel-message panel-message--warning">
          Transaction history is only available on Sepolia (chain {historyChainId}). Switch
          networks to view it.
        </p>
      </section>
    )
  }

  async function handleCopy(hash: string) {
    await navigator.clipboard.writeText(hash)
    setCopiedHash(hash)
    setTimeout(() => setCopiedHash((current) => (current === hash ? null : current)), 1500)
  }

  const isLoading = transfer.isLoading || (!aave.isUnavailable && aave.isLoading)

  return (
    <section className="panel">
      <h2 className="panel-title">Transaction History</h2>

      <div className="btn-row" role="group" aria-label="Filter transactions">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={filter === option.value ? 'btn--toggle is-active' : 'btn--toggle'}
            aria-pressed={filter === option.value}
            onClick={() => setFilter(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {transfer.missingApiKey && (
        <p className="panel-message panel-message--warning">
          Transfer history needs an Etherscan API key. Set VITE_ETHERSCAN_API_KEY in .env (see
          .env.example) to enable it.
        </p>
      )}

      {transfer.isError && (
        <p className="panel-message panel-message--error">
          {transfer.errorMessage ?? 'Could not load transfer history.'}{' '}
          <button type="button" className="btn--ghost" onClick={transfer.refetch}>
            Retry
          </button>
        </p>
      )}

      {aave.isUnavailable ? (
        <p className="panel-message panel-message--warning">
          Aave staking history is unavailable: no Sepolia subgraph is configured. Transfer history
          above is unaffected.
        </p>
      ) : (
        aave.isError && (
          <p className="panel-message panel-message--error">
            {aave.errorMessage ?? 'Could not load Aave staking history.'}{' '}
            <button type="button" className="btn--ghost" onClick={aave.refetch}>
              Retry
            </button>
          </p>
        )
      )}

      {isLoading && transactions.length === 0 ? (
        <p className="panel-message">Loading transaction history…</p>
      ) : transactions.length === 0 ? (
        <p className="panel-message">No transactions found.</p>
      ) : (
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Token</th>
                <th>Amount</th>
                <th>Time</th>
                <th>Tx</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.id}>
                  <td>{OPERATION_LABEL[tx.operation]}</td>
                  <td>{tx.tokenSymbol}</td>
                  <td className="amount">{formatTokenAmount(tx.amountRaw, tx.amountDecimals)}</td>
                  <td>
                    <span className="history-time">{formatRelativeTime(tx.timestamp)}</span>
                  </td>
                  <td>
                    <span className="history-hash">
                      <a href={tx.explorerUrl} target="_blank" rel="noreferrer">
                        {shortenHash(tx.hash)}
                      </a>
                      <button
                        type="button"
                        className="history-copy"
                        onClick={() => handleCopy(tx.hash)}
                        aria-label={`Copy transaction hash ${tx.hash}`}
                      >
                        {copiedHash === tx.hash ? 'Copied' : 'Copy'}
                      </button>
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
          className="btn--ghost"
          onClick={transfer.fetchMore}
          disabled={transfer.isFetchingMore}
        >
          {transfer.isFetchingMore ? 'Loading…' : 'Load more'}
        </button>
      )}
    </section>
  )
}

export default TransactionHistory
