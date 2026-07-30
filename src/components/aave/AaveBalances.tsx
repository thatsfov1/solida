import { useConnection } from 'wagmi'
import { getAaveReserve } from '../../config/aave'
import { sepoliaStablecoins, stablecoinChainId } from '../../config/tokens'
import { useAaveReserveData } from '../../hooks/useAaveReserveData'
import { useStablecoinBalances } from '../../hooks/useStablecoinBalances'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import ConnectWalletButton from '../wallet/ConnectWalletButton'
import EmptyState from '../ui/EmptyState'
import { Panel, PanelTitle, PanelMessage } from '../ui/Panel'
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
      <Panel wide>
        <PanelMessage variant="warning">
          Aave staking is only available on Sepolia (chain {stablecoinChainId}). Switch networks to
          view it.
        </PanelMessage>
      </Panel>
    )
  }

  const isLoading = isWalletLoading || isAaveLoading
  const isError = isWalletError || isAaveError

  return (
    <Panel>
      <PanelTitle>Aave Staking</PanelTitle>
      {isError && (
        <PanelMessage variant="error">
          Could not load Aave data.{' '}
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
              const walletEntry = walletBalances.find(
                (entry) => entry.token.address === token.address,
              )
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
        representing principal plus yield, not two separate numbers. Splitting out interest earned
        would require indexing each wallet&apos;s historical supply and withdraw events, which this
        frontend-only app does not do, so only the current combined balance is shown.
      </p>
    </Panel>
  )
}

export default AaveBalances
