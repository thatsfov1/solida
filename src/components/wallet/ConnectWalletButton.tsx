import { useState } from 'react'
import { useWeb3Modal } from '@web3modal/wagmi/react'
import { useConnection } from 'wagmi'

interface ConnectWalletButtonProps {
  className?: string
}

function ConnectWalletButton({ className = 'btn' }: ConnectWalletButtonProps) {
  const { open } = useWeb3Modal()
  const { isConnecting } = useConnection()
  const [errorMessage, setErrorMessage] = useState<string | undefined>()

  async function handleConnect() {
    setErrorMessage(undefined)
    try {
      await open()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not open the wallet connection modal.')
    }
  }

  return (
    <div className="connect-wallet-action">
      <button type="button" className={className} onClick={handleConnect} disabled={isConnecting}>
        {isConnecting ? 'Connecting…' : 'Connect wallet'}
      </button>
      {errorMessage && (
        <p className="panel-message panel-message--error" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  )
}

export default ConnectWalletButton
