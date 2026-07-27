import PageHeader from '../components/ui/PageHeader'
import AaveBalances from '../components/aave/AaveBalances'
import AaveSupplyWithdrawForm from '../components/aave/AaveSupplyWithdrawForm'

function StakingPage() {
  return (
    <>
      <PageHeader
        title="Staking"
        description="Supply and withdraw stablecoins on Aave, and track aToken balances."
      />
      <AaveBalances />
      <AaveSupplyWithdrawForm />
    </>
  )
}

export default StakingPage
