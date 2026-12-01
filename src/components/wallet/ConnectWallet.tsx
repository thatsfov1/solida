import { useConnection, useDisconnect, useSwitchChain } from 'wagmi'
import { chains } from '../../config/web3'
import ConnectWalletButton from './ConnectWalletButton'
import { BTN_GHOST, cx } from '../ui/classNames'

function shortenAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

function ConnectWallet() {
  const { address, isConnected, chainId } = useConnection()
  const { mutate: disconnect } = useDisconnect()
  const { mutate: switchChain, isPending: isSwitching } = useSwitchChain()

  if (!isConnected) {
    return (
      <div className="flex items-center gap-2 sm:gap-3">
        <ConnectWalletButton />
      </div>
    )
  }

  const currentChain = chains.find((chain) => chain.id === chainId)
  const isSepolia = chainId === chains[0].id

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <div className="flex flex-col items-end leading-[1.3] max-sm:max-w-[116px]">
        <span className="inline-flex items-center gap-1 text-[13px] text-text-h">
          {address ? shortenAddress(address) : ''}
        </span>
        <span className={cx('text-[11px] text-text max-sm:truncate', !isSepolia && 'text-warning')}>
          {currentChain ? currentChain.name : `Unsupported network (chain ${chainId})`}
        </span>
      </div>
      {!isSepolia && (
        <button type="button" className={BTN_GHOST} onClick={() => switchChain({ chainId: chains[0].id })} disabled={isSwitching}>
          {isSwitching ? 'Switching…' : `Switch to ${chains[0].name}`}
        </button>
      )}
      <button type="button" className={cx(BTN_GHOST, 'max-sm:hidden')} onClick={() => disconnect()}>
        Disconnect
      </button>
      <button
        type="button"
        className="flex sm:hidden items-center justify-center w-8 h-8 shrink-0 rounded-lg border border-border bg-transparent text-text-h text-base leading-none cursor-pointer focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
        aria-label="Disconnect"
        title="Disconnect"
        onClick={() => disconnect()}
      >
        <span aria-hidden="true">⏻</span>
      </button>
    </div>
  )
}

export default ConnectWallet
