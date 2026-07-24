import type { Address } from 'viem'

export type HistoryCategory = 'transfer' | 'staking'

export type HistoryOperation = 'incoming' | 'outgoing' | 'supply' | 'withdraw'

export type HistorySource = 'etherscan' | 'aave-subgraph'

export interface HistoryTransaction {
  // Stable, source-specific identity (e.g. `etherscan:{hash}:{contract}:{from}:{to}:{value}`
  // or `aave-subgraph:{entityId}`). Never derived from tx hash alone - a single
  // transaction can contain multiple token transfer or protocol events.
  id: string
  category: HistoryCategory
  operation: HistoryOperation
  hash: `0x${string}`
  blockNumber: bigint | undefined
  // Unix seconds. Undefined only if a source ever omits it; sorting falls
  // back to blockNumber/id in that case.
  timestamp: number | undefined
  tokenSymbol: string
  tokenAddress: Address | undefined
  amountRaw: bigint
  amountDecimals: number
  counterparty: Address | undefined
  chainId: number
  explorerUrl: string
  source: HistorySource
}
