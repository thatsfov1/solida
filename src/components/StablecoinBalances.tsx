import { formatUnits } from 'viem'
import { useConnection } from 'wagmi'
import { stablecoinChainId } from '../config/tokens'
import { useStablecoinBalances } from '../hooks/useStablecoinBalances'

function formatTokenAmount(amount: bigint, decimals: number, maxFractionDigits = 6): string {
  const [whole, fraction = ''] = formatUnits(amount, decimals).split('.')
  const groupedWhole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const trimmedFraction = fraction.slice(0, maxFractionDigits).replace(/0+$/, '')
  return trimmedFraction ? `${groupedWhole}.${trimmedFraction}` : groupedWhole
}

function StablecoinBalances() {
  const { isConnected } = useConnection()
  const { balances, isWrongNetwork, isLoading, isError, refetch } = useStablecoinBalances()

  if (!isConnected) {
    return (
      <section className="balances">
        <p className="balances-message">Connect your wallet to view stablecoin balances.</p>
      </section>
    )
  }

  if (isWrongNetwork) {
    return (
      <section className="balances">
        <p className="balances-message balances-message--warning">
          Stablecoin balances are only available on Sepolia (chain {stablecoinChainId}). Switch
          networks to view them.
        </p>
      </section>
    )
  }

  return (
    <section className="balances">
      <h2 className="balances-title">Stablecoin Balances</h2>
      {isError && (
        <p className="balances-message balances-message--error">
          Could not load balances.{' '}
          <button type="button" className="balances-retry" onClick={() => refetch()}>
            Retry
          </button>
        </p>
      )}
      <table className="balances-table">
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
                <div className="balances-token">
                  <span className="balances-symbol">{token.symbol}</span>
                  <span className="balances-name">{token.name}</span>
                </div>
              </td>
              <td className="balances-amount">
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
    </section>
  )
}

export default StablecoinBalances
