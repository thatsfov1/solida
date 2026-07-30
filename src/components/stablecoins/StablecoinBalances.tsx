import { Link } from 'react-router-dom'
import { getAaveReserve } from '../../config/aave'
import { useStablecoinBalances } from '../../hooks/useStablecoinBalances'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import { Panel, PanelTitle, PanelMessage } from '../ui/Panel'
import { TokenCell } from '../ui/TokenCell'
import { BTN_GHOST } from '../ui/classNames'

// Assumes the caller (WalletPage) already confirmed the wallet is connected
// on Sepolia - this is the main content of the page, not a state gate.
function StablecoinBalances() {
  const { balances, isLoading, isError, refetch } = useStablecoinBalances()

  return (
    <Panel wide>
      <PanelTitle>Stablecoin Balances</PanelTitle>
      {isError && (
        <PanelMessage variant="error">
          Could not load balances.{' '}
          <button type="button" className={BTN_GHOST} onClick={() => refetch()}>
            Retry
          </button>
        </PanelMessage>
      )}
      <ul className="flex flex-col">
        {balances.map(({ token, balance, isError: tokenIsError }) => {
          const isAaveEnabled = getAaveReserve(token.symbol) !== undefined

          return (
            <li
              key={token.address}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 border-b border-border last:border-b-0"
            >
              <TokenCell symbol={token.symbol} name={token.name} />

              <div className="flex items-center gap-4">
                <span className="font-mono text-lg text-text-h text-right">
                  {tokenIsError
                    ? 'Error'
                    : isLoading && balance === undefined
                      ? 'Loading…'
                      : balance !== undefined
                        ? formatTokenAmount(balance, token.decimals)
                        : '—'}
                </span>

                <div className="flex items-center gap-2">
                  <Link to="/transfer" className={BTN_GHOST}>
                    Send
                  </Link>
                  {isAaveEnabled && (
                    <Link to="/staking" className={BTN_GHOST}>
                      Supply
                    </Link>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

export default StablecoinBalances
