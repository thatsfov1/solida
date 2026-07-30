import { useConnection } from 'wagmi'
import PageHeader from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import ConnectWalletButton from '../components/wallet/ConnectWalletButton'
import WrongNetworkNotice from '../components/wallet/WrongNetworkNotice'
import AaveBalances from '../components/aave/AaveBalances'
import AaveSupplyWithdrawForm from '../components/aave/AaveSupplyWithdrawForm'
import AaveFlowCompanion from '../components/aave/AaveFlowCompanion'
import { stablecoinChainId } from '../config/tokens'
import { useAaveFormState } from '../hooks/useAaveFormState'
import { isWrongNetwork as checkWrongNetwork } from '../utils/networkGuard'
import { computeSupplyFlowSteps, computeWithdrawFlowSteps } from '../utils/aaveFlowSteps'
import { PAGE_GRID, PAGE_GRID_SIDEBAR_END, cx } from '../components/ui/classNames'

function StakingPage() {
  const { isConnected, chainId } = useConnection()
  const isWrongNetwork = checkWrongNetwork(isConnected, chainId, stablecoinChainId)

  const formState = useAaveFormState()

  const isAmountChosen =
    formState.mode === 'supply' ? formState.amountResult?.valid === true : formState.withdrawAll ? formState.aTokenBalance !== undefined && formState.aTokenBalance > 0n : formState.amountResult?.valid === true

  const steps =
    formState.mode === 'supply'
      ? computeSupplyFlowSteps({
          isAmountChosen,
          needsApproval: formState.needsApproval,
          supplyStatus: formState.supplyHook.status,
          hasApproveTxHash: formState.supplyHook.approveTxHash !== undefined,
          hasSupplyTxHash: formState.supplyHook.supplyTxHash !== undefined,
        })
      : computeWithdrawFlowSteps({
          isAmountChosen,
          withdrawStatus: formState.withdrawHook.status,
          hasTxHash: formState.withdrawHook.txHash !== undefined,
        })

  return (
    <>
      <PageHeader title="Aave Supply" description="Supply and withdraw supported stablecoins on Sepolia." />

      {!isConnected ? (
        <EmptyState
          title="Connect to use Aave"
          description="Connect a Sepolia wallet to supply stablecoins or withdraw your Aave position."
          action={<ConnectWalletButton />}
        />
      ) : isWrongNetwork ? (
        <WrongNetworkNotice />
      ) : (
        <>
          <AaveBalances />
          <div className={cx(PAGE_GRID, PAGE_GRID_SIDEBAR_END)}>
            <AaveSupplyWithdrawForm {...formState} />
            <AaveFlowCompanion mode={formState.mode} steps={steps} />
          </div>
        </>
      )}
    </>
  )
}

export default StakingPage
