import { useConnection, useDisconnect, useSwitchChain } from 'wagmi'
import { chains } from '../../config/web3'
import CopyButton from '../ui/CopyButton'
import ConnectWalletButton from './ConnectWalletButton'
import '../ui/Panel.css'
import './ConnectWallet.css'

function shortenAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

function ConnectWallet() {
  const { address, isConnected, chainId } = useConnection()
  const { mutate: disconnect } = useDisconnect()
  const { mutate: switchChain, isPending: isSwitching } = useSwitchChain()

  if (!isConnected) {
    return (
      <div className="wallet-bar">
        <ConnectWalletButton />
      </div>
    )
  }

  const currentChain = chains.find((chain) => chain.id === chainId)
  const isSepolia = chainId === chains[0].id

  return (
    <div className="wallet-bar">
      <div className="wallet-info">
        <span className="wallet-address">
          {address ? shortenAddress(address) : ''}
        </span>
        <span className={isSepolia ? 'wallet-network' : 'wallet-network wallet-network--unsupported'}>
          {currentChain ? currentChain.name : `Unsupported network (chain ${chainId})`}
        </span>
      </div>
      {!isSepolia && (
        <button
          type="button"
          className="btn--ghost"
          onClick={() => switchChain({ chainId: chains[0].id })}
          disabled={isSwitching}
        >
          {isSwitching ? 'Switching…' : `Switch to ${chains[0].name}`}
        </button>
      )}
      <button type="button" className="btn--ghost" onClick={() => disconnect()}>
        Disconnect
      </button>
    </div>
  )
}

export default ConnectWallet
