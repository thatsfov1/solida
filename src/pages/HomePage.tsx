import { Link } from 'react-router-dom'
import HeroShowcase from '../components/home/HeroShowcase'
import { BTN, BTN_OUTLINE } from '../components/ui/classNames'

const HIGHLIGHTS = [
  { title: 'Send by @username', text: 'Pay an address or a registered @username on Sepolia.' },
  { title: 'Supply to Aave', text: 'Approve and supply USDC, USDT, or DAI in two wallet steps.' },
  { title: 'Track everything', text: 'Transfers and Aave activity in one history and dashboard.' },
]

function HomePage() {
  return (
    <section className="grid grid-cols-1 min-[900px]:grid-cols-[1.1fr_0.9fr] items-center gap-10 min-[900px]:gap-14 max-w-[1100px] mx-auto mt-[8vh] min-[900px]:mt-[10vh] pb-10">
      <div className="flex flex-col items-start text-left gap-4 max-w-[520px] min-[900px]:max-w-none">
        <span className="inline-flex items-center text-[11px] uppercase tracking-[0.06em] text-accent bg-accent-bg border border-accent-border rounded-full py-[5px] px-3">
          Stablecoin wallet on Sepolia
        </span>
        <h1 className="text-[32px] leading-[1.15] tracking-[0.01em] accent-gradient-text">
          Manage stablecoins with confidence
        </h1>
        <p className="text-text text-sm leading-[1.6]">
          Solida is a lightweight dashboard for viewing USDC, USDT, and DAI balances, sending
          transfers, and supplying to Aave from one connected wallet.
        </p>

        <div className="flex flex-wrap gap-3 mt-1">
          <Link to="/wallet" className={BTN}>
            Open Wallet
          </Link>
          <Link to="/transfer" className={BTN_OUTLINE}>
            Send a Transfer
          </Link>
          <Link to="/dashboard" className={BTN_OUTLINE}>
            View Dashboard
          </Link>
        </div>

        <ul className="grid gap-5 list-none m-0 mt-4 p-0 w-full">
          {HIGHLIGHTS.map((item) => (
            <li key={item.title} className="pl-4 border-l-[3px] border-accent-border">
              <p className="m-0 text-base font-semibold text-text-h">{item.title}</p>
              <p className="m-0 text-sm leading-[1.5]">{item.text}</p>
            </li>
          ))}
        </ul>

        <p className="text-text text-[11px]">
          Running on Sepolia testnet contracts. No mainnet funds are used.
        </p>
      </div>

      <HeroShowcase />
    </section>
  )
}

export default HomePage
