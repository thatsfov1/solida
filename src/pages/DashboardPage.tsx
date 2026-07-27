import AaveTimeline from '../components/dashboard/AaveTimeline'
import AavePositionsTable from '../components/dashboard/AavePositionsTable'
import DashboardOverview from '../components/dashboard/DashboardOverview'
import PageHeader from '../components/ui/PageHeader'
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
        <section className="panel">
          <p className="panel-message">Connect your wallet to view your dashboard.</p>
        </section>
      ) : isWrongNetwork ? (
        <section className="panel">
          <p className="panel-message panel-message--warning">
            The dashboard is only available on Sepolia (chain {stablecoinChainId}). Switch networks to
            continue.
          </p>
        </section>
      ) : (
        <>
          {isBalancesError && (
            <section className="panel">
              <p className="panel-message panel-message--error">
                Could not load some wallet or Aave balances.{' '}
                <button type="button" className="btn--ghost" onClick={refetchBalances}>
                  Retry
                </button>
              </p>
            </section>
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
