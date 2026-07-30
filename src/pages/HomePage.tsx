import { Link } from 'react-router-dom'
import { BTN, BTN_OUTLINE, cx } from '../components/ui/classNames'

const CAPABILITIES = ['Wallet', 'Transfer', 'Aave Staking', 'Activity', 'Dashboard']

const MOCK_TOKENS = [
  { symbol: 'USDC', amount: '6,200.00', dotClass: 'bg-[#2775ca]' },
  { symbol: 'USDT', amount: '3,140.50', dotClass: 'bg-[#26a17b]' },
  { symbol: 'DAI', amount: '3,139.82', dotClass: 'bg-[#f4b731]' },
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
          transfers, and supplying to Aave — all from one connected wallet.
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

        <ul className="flex flex-wrap gap-2 list-none mt-1 p-0">
          {CAPABILITIES.map((capability) => (
            <li
              key={capability}
              className="text-[11px] uppercase tracking-[0.04em] text-text border border-border rounded-lg py-[5px] px-2.5"
            >
              {capability}
            </li>
          ))}
        </ul>

        <p className="text-text text-[11px]">
          Running on Sepolia testnet contracts. No mainnet funds are used.
        </p>
      </div>

      <div className="flex justify-center min-[900px]:justify-end" aria-hidden="true">
        <div className="w-full max-w-[320px] p-5 border border-border rounded-lg bg-surface shadow-[0_20px_40px_-24px_rgba(20,8,30,0.35)]">
          <div className="flex items-baseline justify-between mb-4">
            <span className="text-[10px] uppercase tracking-[0.06em] text-text">Example preview</span>
            <span className="text-xl font-semibold text-text-h">$12,480.32</span>
          </div>
          <ul className="flex flex-col gap-2.5 list-none m-0 mb-4 p-0">
            {MOCK_TOKENS.map((token) => (
              <li key={token.symbol} className="flex items-center gap-2 text-[13px] text-text-h">
                <span className={cx('w-2 h-2 rounded-full shrink-0', token.dotClass)} />
                <span className="font-semibold">{token.symbol}</span>
                <span className="ml-auto font-mono text-text">{token.amount}</span>
              </li>
            ))}
          </ul>
          <p className="text-[10px] text-text text-center m-0">Illustrative balances, not live data</p>
        </div>
      </div>
    </section>
  )
}

export default HomePage
