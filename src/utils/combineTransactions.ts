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

// A supply/withdraw also moves the stablecoin to/from the aToken, so Etherscan
// reports it as a transfer too. The Aave operation is the one worth showing.
// With no Aave operations (e.g. subgraph unavailable) every transfer is kept.
function dropAaveTransfers(transactions: readonly HistoryTransaction[]): HistoryTransaction[] {
  const aaveHashes = new Set(
    transactions.filter((tx) => tx.source === 'aave-subgraph').map((tx) => tx.hash.toLowerCase()),
  )
  return transactions.filter((tx) => tx.source !== 'etherscan' || !aaveHashes.has(tx.hash.toLowerCase()))
}

// Drops Etherscan transfers already covered by an Aave operation, then dedupes
// by the source-specific `id` only - not by tx hash, since a single transaction
// can carry multiple distinct transfer or protocol events.
export function sortAndDedupe(transactions: readonly HistoryTransaction[]): HistoryTransaction[] {
  const byId = new Map<string, HistoryTransaction>()
  for (const tx of dropAaveTransfers(transactions)) {
    byId.set(tx.id, tx)
  }
  return Array.from(byId.values()).sort(compareDescending)
}
