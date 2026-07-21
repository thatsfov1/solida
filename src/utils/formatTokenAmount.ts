import { formatUnits } from 'viem'

export function formatTokenAmount(amount: bigint, decimals: number, maxFractionDigits = 6): string {
  const [whole, fraction = ''] = formatUnits(amount, decimals).split('.')
  const groupedWhole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const trimmedFraction = fraction.slice(0, maxFractionDigits).replace(/0+$/, '')
  return trimmedFraction ? `${groupedWhole}.${trimmedFraction}` : groupedWhole
}
