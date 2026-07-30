import { gql } from '@apollo/client'
import { getAddress, isAddressEqual, type Address } from 'viem'
import { aavePoolAddress, aaveSepoliaReserves } from '../config/aave'
import { historyChainId } from '../config/history'
import { getExplorerTxUrl } from '../config/tokens'
import type { HistoryTransaction } from '../types/transaction'

// Matches solida-aave-history-subgraph/schema.graphql: a single
// `AaveOperation` entity per Supply/Withdraw event on the Aave Pool, with no
// reserve/token metadata of its own (this app's own config/aave.ts supplies
// that - see normalizeAaveEvent). Two aliased calls to the same
// `aaveOperations` field (filtered by `operation`) keep the supply/withdraw
// lists independently capped at `$first`, matching how the rest of the app
// (useDashboardData's possibly-truncated check) expects two separately
// paginated sides rather than one combined, harder-to-reason-about list.
export const AAVE_USER_HISTORY_QUERY = gql`
  query AaveUserHistory($user: Bytes!, $first: Int!) {
    supplyHistory: aaveOperations(
      where: { user: $user, operation: "supply" }
      orderBy: timestamp
      orderDirection: desc
      first: $first
    ) {
      id
      asset
      amount
      timestamp
      txHash
      blockNumber
    }
    withdrawHistory: aaveOperations(
      where: { user: $user, operation: "withdraw" }
      orderBy: timestamp
      orderDirection: desc
      first: $first
    ) {
      id
      asset
      amount
      timestamp
      txHash
      blockNumber
    }
  }
`

export interface AaveSubgraphOperation {
  id: string
  // `Bytes!` - arrives as a lowercase hex string.
  asset: string
  // The Graph's `BigInt!` scalar - arrives as a decimal string, never a float.
  amount: string
  // Also `BigInt!` in this subgraph's schema (unlike the official Aave
  // subgraph's `Int!`) - arrives as a decimal string too.
  timestamp: string
  txHash: string
  blockNumber: string
}

export interface AaveUserHistoryData {
  supplyHistory: AaveSubgraphOperation[]
  withdrawHistory: AaveSubgraphOperation[]
}

export interface AaveUserHistoryVars {
  user: string
  first: number
}

// Normalizes one AaveOperation record. Returns undefined when its asset
// isn't one of this app's configured Aave reserves - the subgraph indexes
// the whole Aave Pool's Supply/Withdraw events, not just Solida's
// stablecoins, so an unrecognized reserve is dropped rather than shown with
// a guessed symbol/decimals (mirrors how useTransferHistory.ts filters
// Etherscan transfers to known stablecoin addresses).
export function normalizeAaveEvent(
  event: AaveSubgraphOperation,
  operation: 'supply' | 'withdraw',
): HistoryTransaction | undefined {
  const reserve = aaveSepoliaReserves.find((candidate) =>
    isAddressEqual(candidate.underlying.address, event.asset as Address),
  )
  if (!reserve) return undefined

  return {
    id: `aave-subgraph:${event.id}`,
    category: 'staking',
    operation,
    hash: event.txHash as `0x${string}`,
    blockNumber: BigInt(event.blockNumber),
    timestamp: Number(event.timestamp),
    tokenSymbol: reserve.symbol,
    tokenAddress: getAddress(event.asset),
    amountRaw: BigInt(event.amount),
    amountDecimals: reserve.underlying.decimals,
    counterparty: aavePoolAddress,
    chainId: historyChainId,
    explorerUrl: getExplorerTxUrl(event.txHash),
    source: 'aave-subgraph',
  }
}
