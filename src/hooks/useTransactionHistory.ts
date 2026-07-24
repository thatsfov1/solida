import { useMemo, useState } from 'react'
import { sortAndDedupe } from '../utils/combineTransactions'
import { filterTransactions, type HistoryFilter } from '../utils/transactionFilter'
import { useAaveHistory } from './useAaveHistory'
import { useTransferHistory } from './useTransferHistory'

export function useTransactionHistory() {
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

  return { filter, setFilter, transactions, transfer, aave }
}
