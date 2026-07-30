import { Link } from 'react-router-dom'
import type { AavePosition } from '../../utils/aavePosition'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import EmptyState from '../ui/EmptyState'
import { Panel, PanelTitle } from '../ui/Panel'
import { TokenCell } from '../ui/TokenCell'
import {
  AMOUNT,
  AMOUNT_MUTED,
  BTN,
  NOTE,
  TABLE,
  TABLE_SCROLL,
  TABLE_TD,
  TABLE_TH,
  TABLE_TR_LAST,
} from '../ui/classNames'

function formatSigned(amountRaw: bigint, decimals: number): string {
  if (amountRaw === 0n) return formatTokenAmount(amountRaw, decimals)
  const isNegative = amountRaw < 0n
  const magnitude = isNegative ? -amountRaw : amountRaw
  return `${isNegative ? '-' : '+'}${formatTokenAmount(magnitude, decimals)}`
}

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
      <PanelTitle>Positions</PanelTitle>
      <div className={TABLE_SCROLL}>
        <table className={TABLE}>
          <thead>
            <tr>
              <th scope="col" className={TABLE_TH}>
                Token
              </th>
              <th scope="col" className={TABLE_TH}>
                Wallet balance
              </th>
              <th scope="col" className={TABLE_TH}>
                Supplied (aToken)
              </th>
              <th scope="col" className={TABLE_TH}>
                Net principal
              </th>
              <th scope="col" className={TABLE_TH}>
                Estimated yield
              </th>
            </tr>
          </thead>
          <tbody>
            {positions.map((position) => (
              <tr key={position.token.address} className={TABLE_TR_LAST}>
                <td className={TABLE_TD}>
                  <TokenCell symbol={position.token.symbol} name={position.token.name} />
                </td>
                <td className={`${TABLE_TD} ${AMOUNT}`}>
                  {position.walletBalanceError ? (
                    'Error'
                  ) : isBalancesLoading && position.walletBalance === undefined ? (
                    'Loading…'
                  ) : position.walletBalance !== undefined ? (
                    formatTokenAmount(position.walletBalance, position.token.decimals)
                  ) : (
                    '—'
                  )}
                </td>
                <td className={`${TABLE_TD} ${AMOUNT}`}>
                  {!position.reserve ? (
                    <span className={AMOUNT_MUTED}>Not available on Aave Sepolia</span>
                  ) : position.aTokenBalanceError ? (
                    'Error'
                  ) : isBalancesLoading && position.aTokenBalance === undefined ? (
                    'Loading…'
                  ) : position.aTokenBalance !== undefined ? (
                    formatTokenAmount(position.aTokenBalance, position.token.decimals)
                  ) : (
                    '—'
                  )}
                </td>
                <td className={`${TABLE_TD} ${AMOUNT}`}>
                  {!position.reserve ? (
                    <span className={AMOUNT_MUTED}>—</span>
                  ) : position.netPrincipal !== undefined ? (
                    formatSigned(position.netPrincipal, position.token.decimals)
                  ) : isHistoryLoading ? (
                    'Loading…'
                  ) : (
                    <span className={AMOUNT_MUTED}>Unavailable</span>
                  )}
                </td>
                <td className={`${TABLE_TD} ${AMOUNT}`}>
                  {!position.reserve ? (
                    <span className={AMOUNT_MUTED}>—</span>
                  ) : position.yield.status === 'available' ? (
                    formatSigned(position.yield.amountRaw, position.token.decimals)
                  ) : isHistoryLoading || isBalancesLoading ? (
                    'Loading…'
                  ) : (
                    <span className={AMOUNT_MUTED}>Unavailable</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={NOTE}>
        Supplied (aToken) is principal plus accrued interest in one rebasing balance. Net principal is
        the sum of your verified on-chain supply amounts minus withdrawals; estimated yield is the
        difference between the two.
      </p>
      {unavailableReasons.length > 0 && (
        <ul className="list-none m-0 mt-2 p-0 flex flex-col gap-1">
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
