import { useConnection } from 'wagmi'
import { stablecoinChainId } from '../../config/tokens'
import { useStablecoinBalances } from '../../hooks/useStablecoinBalances'
import { formatTokenAmount } from '../../utils/formatTokenAmount'
import ConnectWalletButton from '../wallet/ConnectWalletButton'
import EmptyState from '../ui/EmptyState'
import { Panel, PanelTitle, PanelMessage } from '../ui/Panel'
import { TokenCell } from '../ui/TokenCell'
import { AMOUNT, BTN_GHOST, TABLE, TABLE_SCROLL, TABLE_TD, TABLE_TH, TABLE_TR_LAST } from '../ui/classNames'

function StablecoinBalances() {
  const { isConnected } = useConnection()
  const { balances, isWrongNetwork, isLoading, isError, refetch } = useStablecoinBalances()

  if (!isConnected) {
    return (
      <EmptyState
        title="Connect to view balances"
        description="Connect a Sepolia wallet to view your supported stablecoin balances."
        action={<ConnectWalletButton />}
      />
    )
  }

  if (isWrongNetwork) {
    return (
      <Panel wide>
        <PanelMessage variant="warning">
          Stablecoin balances are only available on Sepolia (chain {stablecoinChainId}). Switch
          networks to view them.
        </PanelMessage>
      </Panel>
    )
  }

  return (
    <Panel>
      <PanelTitle>Stablecoin Balances</PanelTitle>
      {isError && (
        <PanelMessage variant="error">
          Could not load balances.{' '}
          <button type="button" className={BTN_GHOST} onClick={() => refetch()}>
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
                Balance
              </th>
            </tr>
          </thead>
          <tbody>
            {balances.map(({ token, balance, isError: tokenIsError }) => (
              <tr key={token.address} className={TABLE_TR_LAST}>
                <td className={TABLE_TD}>
                  <TokenCell symbol={token.symbol} name={token.name} />
                </td>
                <td className={`${TABLE_TD} ${AMOUNT}`}>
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
    </Panel>
  )
}

export default StablecoinBalances
