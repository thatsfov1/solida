import { useSwitchChain } from 'wagmi'
import { chains } from '../../config/web3'
import { Panel, PanelTitle, PanelMessage } from '../ui/Panel'
import { BTN, cx } from '../ui/classNames'

// Focused wrong-network state for the Wallet page: no stale balances behind
// it, just the problem and the one action that fixes it.
function WrongNetworkNotice() {
  const { mutate: switchChain, isPending } = useSwitchChain()
  const targetChain = chains[0]

  return (
    <Panel>
      <PanelTitle>Wrong network</PanelTitle>
      <PanelMessage variant="warning">
        Solida&apos;s wallet features are only available on {targetChain.name}. Switch networks to
        continue.
      </PanelMessage>
      <button
        type="button"
        className={cx(BTN, 'mt-4')}
        onClick={() => switchChain({ chainId: targetChain.id })}
        disabled={isPending}
      >
        {isPending ? 'Switching…' : `Switch to ${targetChain.name}`}
      </button>
    </Panel>
  )
}

export default WrongNetworkNotice
