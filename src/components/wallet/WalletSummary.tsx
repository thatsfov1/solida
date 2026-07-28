import { useConnection } from 'wagmi'
import { chains } from '../../config/web3'
import { useCurrentUsername } from '../../hooks/useUsernameRegistry'
import { shortenHash } from '../../utils/shortenHash'
import CopyButton from '../ui/CopyButton'
import EmptyState from '../ui/EmptyState'
import '../ui/Panel.css'
import './WalletSummary.css'

function WalletSummary() {
  const { address, isConnected, chainId } = useConnection()
  const { username, isLoading: isUsernameLoading } = useCurrentUsername(address)

  if (!isConnected) {
    return (
      <EmptyState
        title="Wallet not connected"
        description="Connect your wallet using the button in the navigation bar to view your address and network."
      />
    )
  }

  const currentChain = chains.find((chain) => chain.id === chainId)
  const isSepolia = chainId === 11155111

  return (
    <section className="panel">
      <h2 className="panel-title">Wallet account</h2>
      <dl className="wallet-summary-list">
        <div className="wallet-summary-row">
          <dt>Address</dt>
          <dd className="wallet-summary-value">
            <span className="wallet-summary-address">{address ? shortenHash(address) : '—'}</span>
            {address && <CopyButton value={address} label="wallet address" />}
          </dd>
        </div>
        <div className="wallet-summary-row">
          <dt>Network</dt>
          <dd className={isSepolia ? 'network-chip' : 'network-chip network-chip--unsupported'}>
            {currentChain ? currentChain.name : `Unsupported network (chain ${chainId})`}
          </dd>
        </div>
        <div className="wallet-summary-row">
          <dt>Username</dt>
          <dd>{isUsernameLoading ? 'Loading…' : username ? `@${username}` : 'Not registered'}</dd>
        </div>
      </dl>
      {!isSepolia && (
        <p className="panel-message panel-message--warning">
          Switch to Sepolia to use Solida’s wallet, transfer, Aave, and history features.
        </p>
      )}
    </section>
  )
}

export default WalletSummary
