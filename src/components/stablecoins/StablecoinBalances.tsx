import { useConnection } from 'wagmi'
import { stablecoinChainId } from '../../config/tokens'
import { useStablecoinBalances } from '../../hooks/useStablecoinBalances'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import '../ui/Panel.css'

function StablecoinBalances() {
  const { isConnected } = useConnection()
  const { balances, isWrongNetwork, isLoading, isError, refetch } = useStablecoinBalances()

  if (!isConnected) {
    return (
      <section className="panel panel--wide">
        <p className="panel-message">Connect your wallet to view stablecoin balances.</p>
      </section>
    )
  }

  if (isWrongNetwork) {
    return (
      <section className="panel panel--wide">
        <p className="panel-message panel-message--warning">
          Stablecoin balances are only available on Sepolia (chain {stablecoinChainId}). Switch
          networks to view them.
        </p>
      </section>
    )
  }

  return (
    <section className="panel">
      <h2 className="panel-title">Stablecoin Balances</h2>
      {isError && (
        <p className="panel-message panel-message--error">
          Could not load balances.{' '}
          <button type="button" className="btn--ghost" onClick={() => refetch()}>
            Retry
          </button>
        </p>
      )}
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>Token</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {balances.map(({ token, balance, isError: tokenIsError }) => (
              <tr key={token.address}>
                <td>
                  <div className="token">
                    <span className="token-symbol">{token.symbol}</span>
                    <span className="token-name">{token.name}</span>
                  </div>
                </td>
                <td className="amount">
                  {tokenIsError
                    ? 'Error'
                    : isLoading && balance === undefined
                      ? 'Loading…'
                      : balance !== undefined
                        ? formatTokenAmount(balance, token.decimals)
                        : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default StablecoinBalances
