import { getAddress, isAddressEqual, type Address } from 'viem'
import { historyChainId } from '../config/history'
import { getExplorerTxUrl } from '../config/tokens'
import type { HistoryTransaction } from '../types/transaction'
import type { EtherscanTransfer } from './etherscan'

export function normalizeEtherscanTransfer(
  row: EtherscanTransfer,
  connectedAddress: Address,
): HistoryTransaction {
  const from = getAddress(row.from)
  const to = getAddress(row.to)
  const isOutgoing = isAddressEqual(from, connectedAddress)

  return {
    // Etherscan's tokentx rows have no log index; a single tx can contain
    // several transfer events, so the id must include every distinguishing
    // field rather than just the tx hash.
    id: `etherscan:${row.hash}:${row.contractAddress}:${row.from}:${row.to}:${row.value}`,
    category: 'transfer',
    operation: isOutgoing ? 'outgoing' : 'incoming',
    hash: row.hash as `0x${string}`,
    blockNumber: row.blockNumber ? BigInt(row.blockNumber) : undefined,
    timestamp: row.timeStamp ? Number(row.timeStamp) : undefined,
    tokenSymbol: row.tokenSymbol,
    tokenAddress: getAddress(row.contractAddress),
    amountRaw: BigInt(row.value),
    amountDecimals: Number(row.tokenDecimal),
    counterparty: isOutgoing ? to : from,
    chainId: historyChainId,
    explorerUrl: getExplorerTxUrl(row.hash),
    source: 'etherscan',
  }
}
