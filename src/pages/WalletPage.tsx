import PageHeader from '../components/ui/PageHeader'
import WalletSummary from '../components/wallet/WalletSummary'
import StablecoinBalances from '../components/stablecoins/StablecoinBalances'

function WalletPage() {
  return (
    <>
      <PageHeader title="Wallet" description="Your connection status and stablecoin balances." />
      <div className="page-grid page-grid--sidebar">
        <WalletSummary />
        <StablecoinBalances />
      </div>
    </>
  )
}

export default WalletPage
