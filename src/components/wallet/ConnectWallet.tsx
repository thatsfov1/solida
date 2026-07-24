import { useState } from 'react'
import { useWeb3Modal } from '@web3modal/wagmi/react'
import { useConnection, useDisconnect, useSwitchChain } from 'wagmi'
import { chains, isSupportedChainId } from '../../config/web3'
import '../ui/Panel.css'
import './ConnectWallet.css'

function shortenAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

function ConnectWallet() {
  const { open } = useWeb3Modal()
  const { address, isConnected, isConnecting, chainId } = useConnection()
  const { mutate: disconnect } = useDisconnect()
  const { mutate: switchChain, isPending: isSwitching } = useSwitchChain()
  const [connectError, setConnectError] = useState<string | null>(null)

  async function handleConnect() {
    setConnectError(null)
    try {
      await open()
    } catch (error) {
      setConnectError(
        error instanceof Error ? error.message : 'Could not open the wallet connection modal.',
      )
    }
  }

  if (!isConnected) {
    return (
      <div className="wallet-bar">
        <button type="button" className="btn" onClick={handleConnect} disabled={isConnecting}>
          {isConnecting ? 'Connecting…' : 'Connect Wallet'}
        </button>
        {connectError && <p className="panel-message panel-message--error">{connectError}</p>}
      </div>
    )
  }

  const currentChain = chains.find((chain) => chain.id === chainId)
  const supported = chainId !== undefined && isSupportedChainId(chainId)

  return (
    <div className="wallet-bar">
      <div className="wallet-info">
        <span className="wallet-address">{address ? shortenAddress(address) : ''}</span>
        <span className={supported ? 'wallet-network' : 'wallet-network wallet-network--unsupported'}>
          {currentChain ? currentChain.name : `Unsupported network (chain ${chainId})`}
        </span>
      </div>
      {!supported && (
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
