import { useConnection } from 'wagmi'
import PageHeader from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import ConnectWalletButton from '../components/wallet/ConnectWalletButton'
import WrongNetworkNotice from '../components/wallet/WrongNetworkNotice'
import TransactionHistory from '../components/history/TransactionHistory'
import HistoryCompanion from '../components/history/HistoryCompanion'
import { historyChainId } from '../config/history'
import { useTransactionHistory } from '../hooks/useTransactionHistory'
import { isWrongNetwork as checkWrongNetwork } from '../utils/networkGuard'
import { PAGE_GRID, PAGE_GRID_SIDEBAR_END, cx } from '../components/ui/classNames'

function HistoryPage() {
  const { isConnected, chainId } = useConnection()
  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, historyChainId)

  const historyState = useTransactionHistory()

  return (
    <>
      <PageHeader title="Activity" description="Your stablecoin transfers and Aave operations on Sepolia." />

      {!isConnected ? (
        <EmptyState
          title="Connect to view activity"
          description="Connect a Sepolia wallet to see your transfer and Aave history."
          action={<ConnectWalletButton />}
        />
      ) : isWrongNetwork ? (
        <WrongNetworkNotice />
      ) : (
        <div className={cx(PAGE_GRID, PAGE_GRID_SIDEBAR_END)}>
          <TransactionHistory {...historyState} />
          <HistoryCompanion filter={historyState.filter} />
        </div>
      )}
    </>
  )
}

export default HistoryPage
