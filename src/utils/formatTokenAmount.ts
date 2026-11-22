import { formatUnits } from 'viem'

// Display formatting: truncates (never rounds up) to maxFractionDigits, groups
// thousands and trims trailing zeros. A non-zero amount that truncates to zero
// is shown as "<0.000001" (threshold follows maxFractionDigits) instead of "0".
export function formatTokenAmount(amount: bigint, decimals: number, maxFractionDigits = 6): string {
  const [whole, fraction = ''] = formatUnits(amount, decimals).split('.')
  const groupedWhole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const trimmedFraction = fraction.slice(0, maxFractionDigits).replace(/0+$/, '')
  if (!trimmedFraction && amount > 0n && groupedWhole === '0') return `<${smallestDisplayUnit(maxFractionDigits)}`
  return trimmedFraction ? `${groupedWhole}.${trimmedFraction}` : groupedWhole
}

export function smallestDisplayUnit(maxFractionDigits: number): string {
  return maxFractionDigits > 0 ? `0.${'0'.repeat(maxFractionDigits - 1)}1` : '1'
}
