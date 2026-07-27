import PageHeader from '../components/ui/PageHeader'
import WalletSummary from '../components/wallet/WalletSummary'
import StablecoinBalances from '../components/stablecoins/StablecoinBalances'
import UsernameManager from '../components/wallet/UsernameManager'

function WalletPage() {
  return (
    <>
      <PageHeader title="Wallet" description="Your connection status and stablecoin balances." />
      <div className="page-grid page-grid--sidebar">
        <WalletSummary />
        <StablecoinBalances />
      </div>
      <UsernameManager />
    </>
  )
}

export default WalletPage
