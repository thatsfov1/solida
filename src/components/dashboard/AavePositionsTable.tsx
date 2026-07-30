import { Link } from 'react-router-dom'
import type { AavePosition } from '../../utils/aavePosition'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import EmptyState from '../ui/EmptyState'
import { Panel, PanelTitle } from '../ui/Panel'
import { TokenCell } from '../ui/TokenCell'
import { AMOUNT_MUTED, BTN, cx } from '../ui/classNames'

function formatSigned(amountRaw: bigint, decimals: number): string {
  if (amountRaw === 0n) return formatTokenAmount(amountRaw, decimals)
  const isNegative = amountRaw < 0n
  const magnitude = isNegative ? -amountRaw : amountRaw
  return `${isNegative ? '-' : '+'}${formatTokenAmount(magnitude, decimals)}`
}

const STAT_LABEL = 'text-[10px] uppercase tracking-[0.04em] text-text'
const STAT_VALUE = 'font-mono text-sm text-text-h'

interface AavePositionsTableProps {
  positions: AavePosition[]
  isBalancesLoading: boolean
  isHistoryLoading: boolean
}

function AavePositionsTable({ positions, isBalancesLoading, isHistoryLoading }: AavePositionsTableProps) {
  const aaveEnabled = positions.filter((position) => position.reserve !== undefined)
  const balancesSettled = aaveEnabled.every(
    (position) => position.aTokenBalance !== undefined || position.aTokenBalanceError,
  )
  const hasAnyAavePosition = aaveEnabled.some(
    (position) => position.aTokenBalance !== undefined && position.aTokenBalance > 0n,
  )

  if (aaveEnabled.length > 0 && !isBalancesLoading && balancesSettled && !hasAnyAavePosition) {
    return (
      <EmptyState
        title="No Aave position yet"
        description="Supply a stablecoin to start earning yield on Aave Sepolia. Your wallet balances above are unaffected either way."
        action={
          <Link to="/staking" className={BTN}>
            Supply on Aave
          </Link>
        }
      />
    )
  }

  const unavailableReasons = Array.from(
    new Set(
      positions
        .filter((position) => position.reserve !== undefined && position.yield.status === 'unavailable')
        .map((position) => (position.yield.status === 'unavailable' ? position.yield.reason : '')),
    ),
  ).filter((reason) => reason !== '')

  return (
    <Panel wide>
      <PanelTitle>Token Positions</PanelTitle>
      <ul className="flex flex-col">
        {positions.map((position) => {
          const notSupplied =
            position.reserve !== undefined && !position.aTokenBalanceError && position.aTokenBalance === 0n

          return (
            <li
              key={position.token.address}
              className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4 border-b border-border last:border-b-0"
            >
              <TokenCell symbol={position.token.symbol} name={position.token.name} />

              <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
                <div className="flex flex-col items-end gap-0.5 min-w-[92px]">
                  <span className={STAT_LABEL}>Wallet</span>
                  <span className={STAT_VALUE}>
                    {position.walletBalanceError ? (
                      'Error'
                    ) : isBalancesLoading && position.walletBalance === undefined ? (
                      'Loading…'
                    ) : position.walletBalance !== undefined ? (
                      formatTokenAmount(position.walletBalance, position.token.decimals)
                    ) : (
                      '—'
                    )}
                  </span>
                </div>

                {!position.reserve ? (
                  <div className="flex flex-col items-end gap-0.5 min-w-[92px]">
                    <span className={STAT_LABEL}>Supplied to Aave</span>
                    <span className={AMOUNT_MUTED}>Not available on Aave Sepolia</span>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col items-end gap-0.5 min-w-[92px]">
                      <span className={STAT_LABEL}>Supplied to Aave</span>
                      <span className={notSupplied ? AMOUNT_MUTED : cx(STAT_VALUE, 'text-accent')}>
                        {position.aTokenBalanceError
                          ? 'Error'
                          : isBalancesLoading && position.aTokenBalance === undefined
                            ? 'Loading…'
                            : notSupplied
                              ? 'Not supplied'
                              : position.aTokenBalance !== undefined
                                ? formatTokenAmount(position.aTokenBalance, position.token.decimals)
                                : '—'}
                      </span>
                    </div>

                    <div className="flex flex-col items-end gap-0.5 min-w-[92px]">
                      <span className={STAT_LABEL}>Estimated yield</span>
                      <span className={STAT_VALUE}>
                        {notSupplied ? (
                          <span className={AMOUNT_MUTED}>Not supplied</span>
                        ) : position.yield.status === 'available' ? (
                          formatSigned(position.yield.amountRaw, position.token.decimals)
                        ) : isHistoryLoading || isBalancesLoading ? (
                          'Loading…'
                        ) : (
                          <span className={AMOUNT_MUTED}>Unavailable</span>
                        )}
                      </span>
                      {!notSupplied && (
                        <span className="text-[10px] text-text">
                          Net principal{' '}
                          {position.netPrincipal !== undefined
                            ? formatSigned(position.netPrincipal, position.token.decimals)
                            : isHistoryLoading
                              ? '…'
                              : 'unavailable'}
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {unavailableReasons.length > 0 && (
        <ul className="list-none m-0 mt-3 p-0 flex flex-col gap-1">
          {unavailableReasons.map((reason) => (
            <li key={reason} className="text-[11px] text-text m-0">
              {reason}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

export default AavePositionsTable
