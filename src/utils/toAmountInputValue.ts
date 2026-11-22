import { formatUnits } from 'viem'

// Full-precision value for an amount <input> (e.g. the "Max" button): no
// thousands separators, no truncation, so it parses back to exactly `amount`
// via parseUnits. Never use formatTokenAmount (display-only) for this.
export function toAmountInputValue(amount: bigint, decimals: number): string {
  return formatUnits(amount, decimals)
}
