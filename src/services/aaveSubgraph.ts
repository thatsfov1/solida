import { gql } from '@apollo/client'
import { getAddress } from 'viem'
import { aavePoolAddress } from '../config/aave'
import { historyChainId } from '../config/history'
import { getExplorerTxUrl } from '../config/tokens'
import type { HistoryTransaction } from '../types/transaction'

// Verified against the official Aave v3 subgraph schema
// (github.com/aave/protocol-subgraphs, schemas/v3.schema.graphql):
// `User.supplyHistory: [Supply!]! @derivedFrom(field: "user")` and
// `User.redeemUnderlyingHistory: [RedeemUnderlying!]! @derivedFrom(field: "user")`,
// both implementing `UserTransaction { id, txHash, timestamp }` with
// `reserve: Reserve! { symbol, decimals, underlyingAsset }`. No other field
// names are assumed.
export const AAVE_USER_HISTORY_QUERY = gql`
  query AaveUserHistory($user: ID!, $first: Int!) {
    user(id: $user) {
      id
      supplyHistory(first: $first, orderBy: timestamp, orderDirection: desc) {
        id
        txHash
        timestamp
        amount
        reserve {
          symbol
          decimals
          underlyingAsset
        }
      }
      redeemUnderlyingHistory(first: $first, orderBy: timestamp, orderDirection: desc) {
        id
        txHash
        timestamp
        amount
        reserve {
          symbol
          decimals
          underlyingAsset
        }
      }
    }
  }
`

export interface AaveSubgraphReserve {
  symbol: string
  decimals: number
  underlyingAsset: string
}

export interface AaveSubgraphEvent {
  id: string
  txHash: string
  // GraphQL `Int!` - arrives as a JSON number.
  timestamp: number
  // The Graph's `BigInt!` scalar - arrives as a decimal string, never a float.
  amount: string
  reserve: AaveSubgraphReserve
}

export interface AaveUserHistoryData {
  user: {
    id: string
    supplyHistory: AaveSubgraphEvent[]
    redeemUnderlyingHistory: AaveSubgraphEvent[]
  } | null
}

export interface AaveUserHistoryVars {
  user: string
  first: number
}

export function normalizeAaveEvent(
  event: AaveSubgraphEvent,
  operation: 'supply' | 'withdraw',
): HistoryTransaction {
  return {
    id: `aave-subgraph:${event.id}`,
    category: 'staking',
    operation,
    hash: event.txHash as `0x${string}`,
    blockNumber: undefined,
    timestamp: event.timestamp,
    tokenSymbol: event.reserve.symbol,
    tokenAddress: getAddress(event.reserve.underlyingAsset),
    amountRaw: BigInt(event.amount),
    amountDecimals: event.reserve.decimals,
    counterparty: aavePoolAddress,
    chainId: historyChainId,
    explorerUrl: getExplorerTxUrl(event.txHash),
    source: 'aave-subgraph',
  }
}
