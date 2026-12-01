import { useState } from 'react'
import { useWeb3Modal } from '@web3modal/wagmi/react'
import { useConnection } from 'wagmi'
import { BTN } from '../ui/classNames'
import { PanelMessage } from '../ui/Panel'

interface ConnectWalletButtonProps {
  className?: string
  // Navbar use: shows a shorter label below 640px (full text stays in aria-label).
  compact?: boolean
}

function ConnectWalletButton({ className = BTN, compact = false }: ConnectWalletButtonProps) {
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
    <div className="grid gap-1.5">
      <button
        type="button"
        className={className}
        onClick={handleConnect}
        disabled={isConnecting}
        aria-label={compact ? (isConnecting ? 'Connecting…' : 'Connect wallet') : undefined}
      >
        {isConnecting ? (
          'Connecting…'
        ) : compact ? (
          <>
            <span className="max-sm:hidden">Connect wallet</span>
            <span className="sm:hidden">Connect</span>
          </>
        ) : (
          'Connect wallet'
        )}
      </button>
      {errorMessage && (
        <PanelMessage variant="error" role="alert">
          {errorMessage}
        </PanelMessage>
      )}
    </div>
  )
}

export default ConnectWalletButton
