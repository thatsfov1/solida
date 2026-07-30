import { useConnection } from 'wagmi'
import PageHeader from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import ConnectWalletButton from '../components/wallet/ConnectWalletButton'
import WrongNetworkNotice from '../components/wallet/WrongNetworkNotice'
import WalletPortfolioSummary from '../components/wallet/WalletPortfolioSummary'
import StablecoinBalances from '../components/stablecoins/StablecoinBalances'
import UsernameManager from '../components/wallet/UsernameManager'
import { stablecoinChainId } from '../config/tokens'
import { isWrongNetwork as checkWrongNetwork } from '../utils/networkGuard'

function WalletPage() {
  const { isConnected, chainId } = useConnection()
  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, stablecoinChainId)

  return (
    <>
      <PageHeader title="Wallet" description="Your Sepolia stablecoin balances" />

      {!isConnected ? (
        <EmptyState
          title="Connect to view your wallet"
          description="Connect a Sepolia wallet to see your stablecoin balances and manage your @username."
          action={<ConnectWalletButton />}
        />
      ) : isWrongNetwork ? (
        <WrongNetworkNotice />
      ) : (
        <>
          <WalletPortfolioSummary />
          <StablecoinBalances />
          <UsernameManager />
        </>
      )}
    </>
  )
}

export default WalletPage
