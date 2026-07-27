import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import ConnectWallet from '../wallet/ConnectWallet'
import MobileNavigation from './MobileNavigation'
import { NAV_LINKS } from './navLinks'
import './Navbar.css'

function navLinkClassName({ isActive }: { isActive: boolean }) {
  return isActive ? 'navbar-link is-active' : 'navbar-link'
}

function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  useEffect(() => {
    if (!isMenuOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsMenuOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isMenuOpen])

  return (
    <header className="navbar">
      <div className="navbar-bar container">
        <NavLink to="/" className="navbar-brand" onClick={() => setIsMenuOpen(false)}>
          solida
        </NavLink>

        <nav className="navbar-links" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClassName}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="navbar-actions">
          <ConnectWallet />
          <button
            type="button"
            className="navbar-toggle"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <span aria-hidden="true">{isMenuOpen ? '✕' : '☰'}</span>
          </button>
        </div>
      </div>

      <MobileNavigation isOpen={isMenuOpen} onNavigate={() => setIsMenuOpen(false)} />
    </header>
  )
}

export default Navbar
