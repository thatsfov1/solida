import AaveTimeline from '../components/dashboard/AaveTimeline'
import AavePositionsTable from '../components/dashboard/AavePositionsTable'
import DashboardOverview from '../components/dashboard/DashboardOverview'
import ConnectWalletButton from '../components/wallet/ConnectWalletButton'
import EmptyState from '../components/ui/EmptyState'
import PageHeader from '../components/ui/PageHeader'
import { Panel, PanelMessage } from '../components/ui/Panel'
import { BTN_GHOST } from '../components/ui/classNames'
import { stablecoinChainId } from '../config/tokens'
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
      <PageHeader
        title="Dashboard"
        description="A combined view of your wallet and Aave Sepolia position - live balances, verified net principal, and an estimated yield, computed entirely from on-chain data and your own supply/withdraw history."
      />

      {!isConnected ? (
        <EmptyState
          title="Connect to view your dashboard"
          description="Connect a Sepolia wallet to see your stablecoin and Aave positions."
          action={<ConnectWalletButton />}
        />
      ) : isWrongNetwork ? (
        <Panel>
          <PanelMessage variant="warning">
            The dashboard is only available on Sepolia (chain {stablecoinChainId}). Switch networks to
            continue.
          </PanelMessage>
        </Panel>
      ) : (
        <>
          {isBalancesError && (
            <Panel>
              <PanelMessage variant="error">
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
        </>
      )}
    </>
  )
}

export default DashboardPage
