import type { HistoryTransaction } from '../types/transaction'

// Newest first. Falls back to blockNumber, then id, when timestamps are
// equal or missing, so ordering stays deterministic across re-renders.
function compareDescending(a: HistoryTransaction, b: HistoryTransaction): number {
  if (a.timestamp !== undefined && b.timestamp !== undefined && a.timestamp !== b.timestamp) {
    return b.timestamp - a.timestamp
  }
  if (a.blockNumber !== undefined && b.blockNumber !== undefined && a.blockNumber !== b.blockNumber) {
    return a.blockNumber > b.blockNumber ? -1 : 1
  }
  if (a.id === b.id) return 0
  return a.id < b.id ? 1 : -1
}

// Dedupes by the source-specific `id` only - never by tx hash alone, since a
// single transaction can carry multiple distinct transfer or protocol events.
export function sortAndDedupe(transactions: readonly HistoryTransaction[]): HistoryTransaction[] {
  const byId = new Map<string, HistoryTransaction>()
  for (const tx of transactions) {
    byId.set(tx.id, tx)
  }
  return Array.from(byId.values()).sort(compareDescending)
}
