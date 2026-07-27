import PageHeader from '../components/ui/PageHeader'
import TransactionHistory from '../components/history/TransactionHistory'

function HistoryPage() {
  return (
    <>
      <PageHeader
        title="History"
        description="Transfers and Aave staking activity for your wallet."
      />
      <TransactionHistory />
    </>
  )
}

export default HistoryPage
