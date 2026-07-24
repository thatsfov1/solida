import type { Address } from 'viem'
import { etherscanApiBaseUrl } from '../config/history'

// Row shape for module=account&action=tokentx, per
// https://docs.etherscan.io/api-reference/endpoint/tokentx
export interface EtherscanTransfer {
  hash: string
  from: string
  to: string
  value: string
  tokenName: string
  tokenSymbol: string
  tokenDecimal: string
  timeStamp: string
  blockNumber: string
  contractAddress: string
  transactionIndex: string
}

export class EtherscanApiError extends Error {}
export class EtherscanRateLimitError extends EtherscanApiError {}

export interface FetchErc20TransfersParams {
  address: Address
  chainId: number
  apiKey: string
  page: number
  offset: number
  sort?: 'asc' | 'desc'
  signal?: AbortSignal
}

interface EtherscanTokenTxResponse {
  status: string
  message: string
  result: EtherscanTransfer[] | string
}

export async function fetchErc20Transfers({
  address,
  chainId,
  apiKey,
  page,
  offset,
  sort = 'desc',
  signal,
}: FetchErc20TransfersParams): Promise<EtherscanTransfer[]> {
  const url = new URL(etherscanApiBaseUrl)
  url.searchParams.set('chainid', String(chainId))
  url.searchParams.set('module', 'account')
  url.searchParams.set('action', 'tokentx')
  url.searchParams.set('address', address)
  url.searchParams.set('page', String(page))
  url.searchParams.set('offset', String(offset))
  url.searchParams.set('sort', sort)
  url.searchParams.set('apikey', apiKey)

  const response = await fetch(url, { signal })
  if (!response.ok) {
    throw new EtherscanApiError(`Etherscan request failed with status ${response.status}.`)
  }

  const body = (await response.json()) as EtherscanTokenTxResponse

  if (body.status === '1' && Array.isArray(body.result)) {
    return body.result
  }

  // Etherscan represents "no history yet" as a status:"0" response rather
  // than an HTTP error - this is not a failure.
  if (body.message === 'No transactions found') {
    return []
  }

  const detail = typeof body.result === 'string' ? body.result : body.message

  if (/rate limit/i.test(detail)) {
    throw new EtherscanRateLimitError(detail)
  }

  throw new EtherscanApiError(detail || 'Etherscan request failed.')
}
