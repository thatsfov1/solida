import { Link } from 'react-router-dom'
import '../components/ui/Panel.css'
import './HomePage.css'

function HomePage() {
  return (
    <section className="home-hero">
      <h1 className="home-hero-title">solida</h1>
      <p className="home-hero-description">
        A stablecoin wallet dApp for viewing balances, sending transfers, and earning yield with
        Aave.
      </p>
      <Link to="/wallet" className="btn">
        Open Wallet
      </Link>
      <p className="home-hero-note">Development network: Sepolia.</p>
    </section>
  )
}

export default HomePage
