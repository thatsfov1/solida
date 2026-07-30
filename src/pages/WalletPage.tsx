import PageHeader from '../components/ui/PageHeader'
import WalletSummary from '../components/wallet/WalletSummary'
import StablecoinBalances from '../components/stablecoins/StablecoinBalances'
import UsernameManager from '../components/wallet/UsernameManager'
import { PAGE_GRID, PAGE_GRID_SIDEBAR, cx } from '../components/ui/classNames'

function WalletPage() {
  return (
    <>
      <PageHeader title="Wallet" description="Your connection status and stablecoin balances." />
      <div className={cx(PAGE_GRID, PAGE_GRID_SIDEBAR)}>
        <WalletSummary />
        <StablecoinBalances />
      </div>
      <UsernameManager />
    </>
  )
}

export default WalletPage
