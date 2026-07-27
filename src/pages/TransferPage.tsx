import PageHeader from '../components/ui/PageHeader'
import TransferForm from '../components/transfer/TransferForm'

function TransferPage() {
  return (
    <>
      <PageHeader title="Transfer" description="Send ERC-20 stablecoins to another address." />
      <TransferForm />
    </>
  )
}

export default TransferPage
