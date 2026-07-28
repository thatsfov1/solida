import { useConnection } from 'wagmi'
import { getAaveReserve } from '../../config/aave'
import { sepoliaStablecoins, stablecoinChainId } from '../../config/tokens'
import { useAaveReserveData } from '../../hooks/useAaveReserveData'
import { useStablecoinBalances } from '../../hooks/useStablecoinBalances'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import ConnectWalletButton from '../wallet/ConnectWalletButton'
import EmptyState from '../ui/EmptyState'
import '../ui/Panel.css'

function AaveBalances() {
  const { isConnected } = useConnection()
  const {
    balances: walletBalances,
    isWrongNetwork,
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

  if (!isConnected) {
    return (
      <EmptyState
        title="Connect to view Aave balances"
        description="Connect a Sepolia wallet to view your wallet and supplied aToken balances."
        action={<ConnectWalletButton />}
      />
    )
  }

  if (isWrongNetwork) {
    return (
      <section className="panel panel--wide">
        <p className="panel-message panel-message--warning">
          Aave staking is only available on Sepolia (chain {stablecoinChainId}). Switch networks to
          view it.
        </p>
      </section>
    )
  }

  const isLoading = isWalletLoading || isAaveLoading
  const isError = isWalletError || isAaveError

  return (
    <section className="panel">
      <h2 className="panel-title">Aave Staking</h2>
      {isError && (
        <p className="panel-message panel-message--error">
          Could not load Aave data.{' '}
          <button
            type="button"
            className="btn--ghost"
            onClick={() => {
              refetchWallet()
              refetchAave()
            }}
          >
            Retry
          </button>
        </p>
      )}
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col">Wallet balance</th>
              <th scope="col">Supplied (aToken)</th>
            </tr>
          </thead>
          <tbody>
            {sepoliaStablecoins.map((token) => {
              const reserve = getAaveReserve(token.symbol)
              const walletEntry = walletBalances.find(
                (entry) => entry.token.address === token.address,
              )
              const reserveEntry = reserve
                ? reserves.find((entry) => entry.reserve.symbol === token.symbol)
                : undefined

              return (
                <tr key={token.address}>
                  <td>
                    <div className="token">
                      <span className="token-symbol">{token.symbol}</span>
                      <span className="token-name">{token.name}</span>
                    </div>
                  </td>
                  <td className="amount">
                    {walletEntry?.isError
                      ? 'Error'
                      : isLoading && walletEntry?.balance === undefined
                        ? 'Loading…'
                        : walletEntry?.balance !== undefined
                          ? formatTokenAmount(walletEntry.balance, token.decimals)
                          : '—'}
                  </td>
                  <td className="amount">
                    {!reserve ? (
                      <span className="amount--muted">Not available on Aave Sepolia</span>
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
      <p className="note">
        Supplied balances include accrued interest: an aToken balance is a single rebasing figure
        representing principal plus yield, not two separate numbers. Splitting out interest earned
        would require indexing each wallet&apos;s historical supply and withdraw events, which this
        frontend-only app does not do, so only the current combined balance is shown.
      </p>
    </section>
  )
}

export default AaveBalances
