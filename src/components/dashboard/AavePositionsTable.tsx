import { Link } from 'react-router-dom'
import type { AavePosition } from '../../utils/aavePosition'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import EmptyState from '../ui/EmptyState'
import '../ui/Panel.css'
import './Dashboard.css'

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
          <Link to="/staking" className="btn">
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
    <section className="panel panel--wide">
      <h2 className="panel-title">Positions</h2>
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col">Wallet balance</th>
              <th scope="col">Supplied (aToken)</th>
              <th scope="col">Net principal</th>
              <th scope="col">Estimated yield</th>
            </tr>
          </thead>
          <tbody>
            {positions.map((position) => (
              <tr key={position.token.address}>
                <td>
                  <div className="token">
                    <span className="token-symbol">{position.token.symbol}</span>
                    <span className="token-name">{position.token.name}</span>
                  </div>
                </td>
                <td className="amount">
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
                <td className="amount">
                  {!position.reserve ? (
                    <span className="amount--muted">Not available on Aave Sepolia</span>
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
                <td className="amount">
                  {!position.reserve ? (
                    <span className="amount--muted">—</span>
                  ) : position.netPrincipal !== undefined ? (
                    formatSigned(position.netPrincipal, position.token.decimals)
                  ) : isHistoryLoading ? (
                    'Loading…'
                  ) : (
                    <span className="amount--muted">Unavailable</span>
                  )}
                </td>
                <td className="amount">
                  {!position.reserve ? (
                    <span className="amount--muted">—</span>
                  ) : position.yield.status === 'available' ? (
                    formatSigned(position.yield.amountRaw, position.token.decimals)
                  ) : isHistoryLoading || isBalancesLoading ? (
                    'Loading…'
                  ) : (
                    <span className="amount--muted">Unavailable</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">
        Supplied (aToken) is principal plus accrued interest in one rebasing balance. Net principal is
        the sum of your verified on-chain supply amounts minus withdrawals; estimated yield is the
        difference between the two.
      </p>
      {unavailableReasons.length > 0 && (
        <ul className="dashboard-yield-notes">
          {unavailableReasons.map((reason) => (
            <li key={reason} className="note">
              {reason}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default AavePositionsTable
