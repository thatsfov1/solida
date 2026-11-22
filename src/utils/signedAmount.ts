import type { HistoryTransaction } from '../types/transaction'
import { formatTokenAmount } from './formatTokenAmount'

// Sign comes from the value itself; exact zero carries no sign.
export function formatSignedValue(amountRaw: bigint, decimals: number): string {
  if (amountRaw === 0n) return formatTokenAmount(amountRaw, decimals)
  const isNegative = amountRaw < 0n
  const magnitude = isNegative ? -amountRaw : amountRaw
  return `${isNegative ? '-' : '+'}${formatTokenAmount(magnitude, decimals)}`
}

// Sign comes from the operation direction (amountRaw is always a magnitude).
export function formatSignedByOperation(tx: Pick<HistoryTransaction, 'operation' | 'amountRaw' | 'amountDecimals'>): string {
  const magnitude = formatTokenAmount(tx.amountRaw, tx.amountDecimals)
  if (tx.operation === 'incoming') return `+${magnitude}`
  if (tx.operation === 'outgoing') return `-${magnitude}`
  return magnitude
}
