import type { HistoryCategory, HistoryTransaction } from '../types/transaction'

export type HistoryFilter = 'all' | 'transfers' | 'staking'

const categoryByFilter: Record<Exclude<HistoryFilter, 'all'>, HistoryCategory> = {
  transfers: 'transfer',
  staking: 'staking',
}

export function filterTransactions(
  transactions: readonly HistoryTransaction[],
  filter: HistoryFilter,
): HistoryTransaction[] {
  if (filter === 'all') return [...transactions]
  const category = categoryByFilter[filter]
  return transactions.filter((tx) => tx.category === category)
}

// Transfers are the only paginated source ("Load more"), so the control is
// only meaningful while the active filter can show transfers.
export function filterIncludesTransfers(filter: HistoryFilter): boolean {
  return filter !== 'staking'
}
