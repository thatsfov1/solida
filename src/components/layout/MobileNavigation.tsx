import { NavLink } from 'react-router-dom'
import { NAV_LINKS } from './navLinks'
import './MobileNavigation.css'

function navLinkClassName({ isActive }: { isActive: boolean }) {
  return isActive ? 'mobile-nav-link is-active' : 'mobile-nav-link'
}

interface MobileNavigationProps {
  isOpen: boolean
  onNavigate: () => void
}

function MobileNavigation({ isOpen, onNavigate }: MobileNavigationProps) {
  return (
    <nav
      id="mobile-navigation"
      className="mobile-nav container"
      aria-label="Mobile navigation"
      hidden={!isOpen}
    >
      {NAV_LINKS.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.end}
          className={navLinkClassName}
          onClick={onNavigate}
        >
          {link.label}
        </NavLink>
      ))}
    </nav>
  )
}

export default MobileNavigation
