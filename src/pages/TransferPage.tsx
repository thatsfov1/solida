import { useConnection } from 'wagmi'
import PageHeader from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import ConnectWalletButton from '../components/wallet/ConnectWalletButton'
import WrongNetworkNotice from '../components/wallet/WrongNetworkNotice'
import TransferForm from '../components/transfer/TransferForm'
import TransferFlowCompanion from '../components/transfer/TransferFlowCompanion'
import { stablecoinChainId } from '../config/tokens'
import { useTransferFormState } from '../hooks/useTransferFormState'
import { isWrongNetwork as checkWrongNetwork } from '../utils/networkGuard'
import { computeTransferFlowSteps } from '../utils/transferFlowSteps'
import { PAGE_GRID, PAGE_GRID_SIDEBAR_END, cx } from '../components/ui/classNames'

function TransferPage() {
  const { isConnected, chainId } = useConnection()
  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, stablecoinChainId)

  const formState = useTransferFormState()

  const steps = computeTransferFlowSteps({
    isRecipientResolved: formState.recipientResult?.valid === true,
    isRecipientResolving: formState.recipientOutcome.status === 'resolving',
    isAmountValid: formState.amountResult.valid,
    transferStatus: formState.status,
    hasTxHash: formState.txHash !== undefined,
  })

  return (
    <>
      <PageHeader title="Send" description="Send supported stablecoins on Sepolia" />

      {!isConnected ? (
        <EmptyState
          title="Connect to send"
          description="Connect a Sepolia wallet to send supported stablecoins."
          action={<ConnectWalletButton />}
        />
      ) : isWrongNetwork ? (
        <WrongNetworkNotice />
      ) : (
        <div className={cx(PAGE_GRID, PAGE_GRID_SIDEBAR_END)}>
          <TransferForm {...formState} />
          <TransferFlowCompanion steps={steps} />
        </div>
      )}
    </>
  )
}

export default TransferPage
