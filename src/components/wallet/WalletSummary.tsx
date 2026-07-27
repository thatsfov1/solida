import { useConnection } from 'wagmi'
import { chains, isSupportedChainId } from '../../config/web3'
import { shortenHash } from '../../utils/shortenHash'
import EmptyState from '../ui/EmptyState'
import '../ui/Panel.css'
import './WalletSummary.css'

function WalletSummary() {
  const { address, isConnected, chainId } = useConnection()

  if (!isConnected) {
    return (
      <EmptyState
        title="Wallet not connected"
        description="Connect your wallet using the button in the navigation bar to view your address and network."
      />
    )
  }

  const currentChain = chains.find((chain) => chain.id === chainId)
  const supported = chainId !== undefined && isSupportedChainId(chainId)

  return (
    <section className="panel">
      <h2 className="panel-title">Connection</h2>
      <dl className="wallet-summary-list">
        <div className="wallet-summary-row">
          <dt>Address</dt>
          <dd>{address ? shortenHash(address) : '—'}</dd>
        </div>
        <div className="wallet-summary-row">
          <dt>Network</dt>
          <dd className={supported ? undefined : 'is-unsupported'}>
            {currentChain ? currentChain.name : `Unsupported network (chain ${chainId})`}
          </dd>
        </div>
      </dl>
    </section>
  )
}

export default WalletSummary
