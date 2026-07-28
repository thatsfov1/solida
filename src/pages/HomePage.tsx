import { Link } from 'react-router-dom'
import '../components/ui/Panel.css'
import './HomePage.css'

const CAPABILITIES = ['Wallet', 'Transfer', 'Aave Staking', 'Activity', 'Dashboard']

const MOCK_TOKENS = [
  { symbol: 'USDC', amount: '6,200.00' },
  { symbol: 'USDT', amount: '3,140.50' },
  { symbol: 'DAI', amount: '3,139.82' },
]

function HomePage() {
  return (
    <section className="home-hero">
      <div className="home-hero-content">
        <span className="home-hero-badge">Stablecoin wallet on Sepolia</span>
        <h1 className="home-hero-title">Manage stablecoins with confidence</h1>
        <p className="home-hero-description">
          Solida is a lightweight dashboard for viewing USDC, USDT, and DAI balances, sending
          transfers, and supplying to Aave — all from one connected wallet.
        </p>

        <div className="home-hero-actions">
          <Link to="/wallet" className="btn">
            Open Wallet
          </Link>
          <Link to="/transfer" className="btn--outline">
            Send a Transfer
          </Link>
          <Link to="/dashboard" className="btn--outline">
            View Dashboard
          </Link>
        </div>

        <ul className="home-hero-capabilities">
          {CAPABILITIES.map((capability) => (
            <li key={capability}>{capability}</li>
          ))}
        </ul>

        <p className="home-hero-note">
          Running on Sepolia testnet contracts. No mainnet funds are used.
        </p>
      </div>

      <div className="home-hero-visual" aria-hidden="true">
        <div className="mock-wallet-card">
          <div className="mock-wallet-card-header">
            <span className="mock-wallet-card-label">Example preview</span>
            <span className="mock-wallet-card-total">$12,480.32</span>
          </div>
          <ul className="mock-wallet-card-tokens">
            {MOCK_TOKENS.map((token) => (
              <li
                key={token.symbol}
                className={`token-chip token-chip--${token.symbol.toLowerCase()}`}
              >
                <span className="token-chip-dot" />
                <span className="token-chip-symbol">{token.symbol}</span>
                <span className="token-chip-amount">{token.amount}</span>
              </li>
            ))}
          </ul>
          <p className="mock-wallet-card-footer">Illustrative balances, not live data</p>
        </div>
      </div>
    </section>
  )
}

export default HomePage
