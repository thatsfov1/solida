import PageHeader from '../components/ui/PageHeader'
import AaveBalances from '../components/aave/AaveBalances'
import AaveSupplyWithdrawForm from '../components/aave/AaveSupplyWithdrawForm'
import { PAGE_GRID, PAGE_GRID_SIDEBAR_END, cx } from '../components/ui/classNames'

function StakingPage() {
  return (
    <>
      <PageHeader
        title="Staking"
        description="Supply and withdraw stablecoins on Aave, and track aToken balances."
      />
      <div className={cx(PAGE_GRID, PAGE_GRID_SIDEBAR_END)}>
        <AaveBalances />
        <AaveSupplyWithdrawForm />
      </div>
    </>
  )
}

export default StakingPage
