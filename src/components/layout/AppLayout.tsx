import { Outlet } from 'react-router-dom'
import Footer from './Footer'
import Navbar from './Navbar'
import './AppLayout.css'

function AppLayout() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <Navbar />
      <div className="testnet-notice" role="status">
        Sepolia testnet · Use test funds only
      </div>
      <main id="main-content" className="app-main">
        <div className="container">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  )
}

export default AppLayout
