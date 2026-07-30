import { getAaveReserve } from '../../config/aave'
import { sepoliaStablecoins } from '../../config/tokens'
import { useAaveReserveData } from '../../hooks/useAaveReserveData'
import { useStablecoinBalances } from '../../hooks/useStablecoinBalances'
import { aggregateNominal, formatNominalAmount } from '../../utils/dashboardAggregate'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import { Panel, PanelMessage } from '../ui/Panel'
import { TokenCell } from '../ui/TokenCell'
import {
  AMOUNT,
  AMOUNT_MUTED,
  BTN_GHOST,
  NOTE,
  TABLE,
  TABLE_SCROLL,
  TABLE_TD,
  TABLE_TH,
  TABLE_TR_LAST,
} from '../ui/classNames'

const NOMINAL_UNAVAILABLE_REASON = 'Aave balances are still loading or unavailable.'

// Assumes the caller (StakingPage) already confirmed the wallet is
// connected on Sepolia. The page's primary, largest visual element: a
// blended total across the connected wallet's Aave-supplied stablecoins,
// plus a compact per-token breakdown. Assumes each stablecoin holds its $1
// peg - see aggregateNominal.
function AaveBalances() {
  const {
    balances: walletBalances,
    isLoading: isWalletLoading,
    isError: isWalletError,
    refetch: refetchWallet,
  } = useStablecoinBalances()
  const {
    reserves,
    isLoading: isAaveLoading,
    isError: isAaveError,
    refetch: refetchAave,
  } = useAaveReserveData()

  const isLoading = isWalletLoading || isAaveLoading
  const isError = isWalletError || isAaveError

  const nominal = aggregateNominal(
    reserves.map((entry) => ({
      amount: entry.aTokenBalance,
      decimals: entry.reserve.underlying.decimals,
      blocked: entry.isError,
    })),
    NOMINAL_UNAVAILABLE_REASON,
  )
  const showSkeleton = isLoading && nominal.status === 'unavailable'

  return (
    <Panel wide>
      <span className="text-[11px] uppercase tracking-[0.05em] text-text">Supplied to Aave</span>

      {showSkeleton ? (
        <span
          className="mt-2 block h-10 w-56 max-w-full rounded skeleton-gradient motion-safe:animate-[overview-skeleton-shimmer_1.4s_ease-in-out_infinite]"
          aria-hidden="true"
        />
      ) : nominal.status === 'available' ? (
        <div className="mt-1 text-4xl md:text-5xl font-mono font-semibold text-text-h leading-tight">
          {formatNominalAmount(nominal.amountRaw)}
        </div>
      ) : (
        <div className="mt-1">
          <span className="text-2xl text-text-h">Unavailable</span>
          <p className="mt-1 text-[11px] text-text">{nominal.reason}</p>
        </div>
      )}

      <p className="mt-1 text-[11px] text-text">
        aToken balances represent supplied principal plus accrued interest - not a live market
        value.
      </p>

      {isError && (
        <PanelMessage variant="error" className="mt-3">
          Could not load some Aave data.{' '}
          <button
            type="button"
            className={BTN_GHOST}
            onClick={() => {
              refetchWallet()
              refetchAave()
            }}
          >
            Retry
          </button>
        </PanelMessage>
      )}

      <div className="mt-6 pt-4 border-t border-border">
        <p className="mb-3 text-[11px] uppercase tracking-[0.05em] text-text">Your stablecoins</p>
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
              </tr>
            </thead>
            <tbody>
              {sepoliaStablecoins.map((token) => {
                const reserve = getAaveReserve(token.symbol)
                const walletEntry = walletBalances.find((entry) => entry.token.address === token.address)
                const reserveEntry = reserve
                  ? reserves.find((entry) => entry.reserve.symbol === token.symbol)
                  : undefined

                return (
                  <tr key={token.address} className={TABLE_TR_LAST}>
                    <td className={TABLE_TD}>
                      <TokenCell symbol={token.symbol} name={token.name} />
                    </td>
                    <td className={`${TABLE_TD} ${AMOUNT}`}>
                      {walletEntry?.isError
                        ? 'Error'
                        : isLoading && walletEntry?.balance === undefined
                          ? 'Loading…'
                          : walletEntry?.balance !== undefined
                            ? formatTokenAmount(walletEntry.balance, token.decimals)
                            : '—'}
                    </td>
                    <td className={`${TABLE_TD} ${AMOUNT}`}>
                      {!reserve ? (
                        <span className={AMOUNT_MUTED}>Not available on Aave Sepolia</span>
                      ) : reserveEntry?.isError ? (
                        'Error'
                      ) : isLoading && reserveEntry?.aTokenBalance === undefined ? (
                        'Loading…'
                      ) : reserveEntry?.aTokenBalance !== undefined ? (
                        formatTokenAmount(reserveEntry.aTokenBalance, token.decimals)
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className={NOTE}>
          Supplied balances include accrued interest: an aToken balance is a single rebasing figure
          representing principal plus yield, not two separate numbers.
        </p>
      </div>
    </Panel>
  )
}

export default AaveBalances
