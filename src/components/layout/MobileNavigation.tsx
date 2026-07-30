import { NavLink } from 'react-router-dom'
import { NAV_LINKS } from './navLinks'
import { CONTAINER, cx } from '../ui/classNames'

const NAV_LINK_BASE =
  'text-[13px] uppercase tracking-[0.04em] text-text no-underline py-2.5 px-3 rounded-lg hover:bg-accent-bg hover:text-text-h focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2'
const NAV_LINK_ACTIVE = 'text-accent bg-accent-bg'

function navLinkClassName({ isActive }: { isActive: boolean }) {
  return cx(NAV_LINK_BASE, isActive && NAV_LINK_ACTIVE)
}

interface MobileNavigationProps {
  isOpen: boolean
  onNavigate: () => void
}

function MobileNavigation({ isOpen, onNavigate }: MobileNavigationProps) {
  return (
    <nav
      id="mobile-navigation"
      className={cx(CONTAINER, isOpen ? 'flex' : 'hidden', 'sm:hidden flex-col gap-1 mt-4')}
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
