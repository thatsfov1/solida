import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import ConnectWallet from '../wallet/ConnectWallet'
import MobileNavigation from './MobileNavigation'
import { NAV_LINKS } from './navLinks'
import { CONTAINER, cx } from '../ui/classNames'

const NAV_LINK_BASE =
  'text-xs uppercase tracking-[0.04em] text-text no-underline py-1 border-b-2 border-transparent hover:text-text-h focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2'
const NAV_LINK_ACTIVE = 'text-text-h border-b-accent'

function navLinkClassName({ isActive }: { isActive: boolean }) {
  return cx(NAV_LINK_BASE, isActive && NAV_LINK_ACTIVE)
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
    <header className="py-5 border-b border-border">
      <div className={cx(CONTAINER, 'flex items-center justify-between gap-4')}>
        <NavLink
          to="/"
          className="text-xl tracking-[0.06em] lowercase accent-gradient-text [font-family:var(--font-mono)] no-underline shrink-0 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
          onClick={() => setIsMenuOpen(false)}
        >
          solida
        </NavLink>

        <nav className="hidden sm:flex items-center gap-[18px] flex-wrap" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClassName}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <ConnectWallet />
          <button
            type="button"
            className="flex sm:hidden items-center justify-center w-8 h-8 rounded-lg border border-border bg-transparent text-text-h text-base leading-none cursor-pointer focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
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
