import AaveTimeline from '../components/dashboard/AaveTimeline'
import AavePositionsTable from '../components/dashboard/AavePositionsTable'
import DashboardDataQuality from '../components/dashboard/DashboardDataQuality'
import DashboardOverview from '../components/dashboard/DashboardOverview'
import ConnectWalletButton from '../components/wallet/ConnectWalletButton'
import WrongNetworkNotice from '../components/wallet/WrongNetworkNotice'
import EmptyState from '../components/ui/EmptyState'
import PageHeader from '../components/ui/PageHeader'
import { Panel, PanelMessage } from '../components/ui/Panel'
import { BTN_GHOST, PAGE_GRID, PAGE_GRID_SIDEBAR_END, cx } from '../components/ui/classNames'
import { useDashboardData } from '../hooks/useDashboardData'

function DashboardPage() {
  const {
    isConnected,
    isWrongNetwork,
    positions,
    summary,
    isBalancesLoading,
    isBalancesError,
    refetchBalances,
    history,
  } = useDashboardData()

  return (
    <>
      <PageHeader title="Dashboard" description="Your wallet and Aave position on Sepolia." />

      {!isConnected ? (
        <EmptyState
          title="Connect to view your dashboard"
          description="Connect a Sepolia wallet to see your stablecoin and Aave positions."
          action={<ConnectWalletButton />}
        />
      ) : isWrongNetwork ? (
        <WrongNetworkNotice />
      ) : (
        <>
          {isBalancesError && (
            <Panel wide>
              <PanelMessage variant="error" role="alert">
                Could not load some wallet or Aave balances.{' '}
                <button type="button" className={BTN_GHOST} onClick={refetchBalances}>
                  Retry
                </button>
              </PanelMessage>
            </Panel>
          )}

          <DashboardOverview
            summary={summary}
            isBalancesLoading={isBalancesLoading}
            isHistoryLoading={history.isLoading}
          />

          <div className={cx(PAGE_GRID, PAGE_GRID_SIDEBAR_END)}>
            <AavePositionsTable
              positions={positions}
              isBalancesLoading={isBalancesLoading}
              isHistoryLoading={history.isLoading}
            />

            <AaveTimeline
              events={history.events}
              isLoading={history.isLoading}
              isError={history.isError}
              errorMessage={history.errorMessage}
              isUnavailable={history.isUnavailable}
              possiblyTruncated={history.possiblyTruncated}
              refetch={history.refetch}
            />
          </div>

          <DashboardDataQuality />
        </>
      )}
    </>
  )
}

export default DashboardPage
