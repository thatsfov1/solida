import { useMemo, useState } from 'react'
import type { HistoryTransaction } from '../types/transaction'
import { sortAndDedupe } from '../utils/combineTransactions'
import { filterTransactions, type HistoryFilter } from '../utils/transactionFilter'
import { useAaveHistory, type UseAaveHistoryResult } from './useAaveHistory'
import { useTransferHistory, type UseTransferHistoryResult } from './useTransferHistory'

export interface UseTransactionHistoryResult {
  filter: HistoryFilter
  setFilter: (filter: HistoryFilter) => void
  // Filtered by `filter`.
  transactions: HistoryTransaction[]
  // Deduped merge of both sources, before category filtering - lets the UI
  // derive accurate per-filter counts without re-fetching or re-merging.
  combined: HistoryTransaction[]
  transfer: UseTransferHistoryResult
  aave: UseAaveHistoryResult
}

export function useTransactionHistory(): UseTransactionHistoryResult {
  const [filter, setFilter] = useState<HistoryFilter>('all')
  const transfer = useTransferHistory()
  const aave = useAaveHistory()

  // Each source's failures stay isolated on `transfer`/`aave` - one going
  // down never hides the other's successful results from this list.
  const combined = useMemo(
    () => sortAndDedupe([...transfer.transactions, ...aave.transactions]),
    [transfer.transactions, aave.transactions],
  )

  const transactions = useMemo(() => filterTransactions(combined, filter), [combined, filter])

  return { filter, setFilter, transactions, combined, transfer, aave }
}
