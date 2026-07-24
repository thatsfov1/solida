import ConnectWallet from './components/wallet/ConnectWallet'
import StablecoinBalances from './components/stablecoins/StablecoinBalances'
import TransferForm from './components/transfer/TransferForm'
import AaveBalances from './components/aave/AaveBalances'
import AaveSupplyWithdrawForm from './components/aave/AaveSupplyWithdrawForm'
import TransactionHistory from './components/history/TransactionHistory'
import './App.css'

function App() {
  return (
    <>
      <header>
        <h1>solida</h1>
        <ConnectWallet />
      </header>

      <main>
        <StablecoinBalances />
        <TransferForm />
        <AaveBalances />
        <AaveSupplyWithdrawForm />
        <TransactionHistory />
      </main>
    </>
  )
}

export default App
