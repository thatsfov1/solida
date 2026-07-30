interface TokenCellProps {
  symbol: string
  name: string
}

export function TokenCell({ symbol, name }: TokenCellProps) {
  return (
    <div className="flex flex-col">
      <span className="font-semibold text-text-h">{symbol}</span>
      <span className="text-[11px] text-text">{name}</span>
    </div>
  )
}
