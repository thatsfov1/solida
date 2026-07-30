import { useConnection } from 'wagmi'
import { chains } from '../../config/web3'
import { useCurrentUsername } from '../../hooks/useUsernameRegistry'
import { shortenHash } from '../../utils/shortenHash'
import CopyButton from '../ui/CopyButton'
import EmptyState from '../ui/EmptyState'
import { Panel, PanelTitle, PanelMessage } from '../ui/Panel'
import { cx } from '../ui/classNames'

const NETWORK_CHIP =
  'inline-flex items-center min-h-[24px] py-0.5 px-2 border border-accent-border rounded-full text-accent bg-accent-bg font-sans text-[11px]'
const NETWORK_CHIP_UNSUPPORTED = 'text-warning border-warning/40 bg-warning-bg'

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
    <Panel>
      <PanelTitle>Wallet account</PanelTitle>
      <dl className="flex flex-col gap-2.5 m-0">
        <div className="flex items-baseline justify-between text-[13px]">
          <dt className="text-text">Address</dt>
          <dd className="m-0 inline-flex items-center gap-2 text-text-h font-mono">
            <span className="whitespace-nowrap">{address ? shortenHash(address) : '—'}</span>
            {address && <CopyButton value={address} label="wallet address" />}
          </dd>
        </div>
        <div className="flex items-baseline justify-between text-[13px]">
          <dt className="text-text">Network</dt>
          <dd className={cx(NETWORK_CHIP, !isSepolia && NETWORK_CHIP_UNSUPPORTED)}>
            {currentChain ? currentChain.name : `Unsupported network (chain ${chainId})`}
          </dd>
        </div>
        <div className="flex items-baseline justify-between text-[13px]">
          <dt className="text-text">Username</dt>
          <dd className="m-0 text-text-h font-mono">
            {isUsernameLoading ? 'Loading…' : username ? `@${username}` : 'Not registered'}
          </dd>
        </div>
      </dl>
      {!isSepolia && (
        <PanelMessage variant="warning">
          Switch to Sepolia to use Solida’s wallet, transfer, Aave, and history features.
        </PanelMessage>
      )}
    </Panel>
  )
}

export default WalletSummary
