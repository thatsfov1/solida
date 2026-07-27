export interface NavLinkItem {
  to: string
  label: string
  end?: boolean
}

export const NAV_LINKS: NavLinkItem[] = [
  { to: '/', label: 'Home', end: true },
  { to: '/wallet', label: 'Wallet' },
  { to: '/transfer', label: 'Transfer' },
  { to: '/staking', label: 'Staking' },
  { to: '/history', label: 'History' },
  { to: '/dashboard', label: 'Dashboard' },
]
