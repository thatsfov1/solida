import { Link } from 'react-router-dom'
import { BTN, BTN_OUTLINE, cx } from '../components/ui/classNames'

const CAPABILITIES = ['Wallet', 'Transfer', 'Aave Staking', 'Activity', 'Dashboard']

const HIGHLIGHTS = [
  { title: 'Send by @username', text: 'Pay an address or a registered @username on Sepolia.' },
  { title: 'Supply to Aave', text: 'Approve and supply USDC, USDT, or DAI in two wallet steps.' },
  { title: 'Track everything', text: 'Transfers and Aave activity in one history and dashboard.' },
]

const TRANSFER_STEPS = ['Enter recipient', 'Review amount', 'Confirm in wallet']
const SUPPLY_STEPS = ['Approve USDC', 'Confirm supply', 'Confirmed on Sepolia']

const PREVIEW_CARD =
  'w-full p-5 border border-border rounded-lg bg-surface shadow-[0_20px_40px_-24px_rgba(20,8,30,0.35)]'
const PREVIEW_LABEL = 'text-[10px] uppercase tracking-[0.06em] text-text'

function PreviewSteps({ steps, doneCount }: { steps: string[]; doneCount: number }) {
  return (
    <ol className="flex flex-col gap-1.5 list-none m-0 mt-4 p-0">
      {steps.map((step, index) => {
        const isDone = index < doneCount
        return (
          <li key={step} className="flex items-center gap-2 text-xs text-text">
            <span
              className={cx(
                'inline-flex items-center justify-center w-4 h-4 rounded-full text-[9px] shrink-0',
                isDone ? 'text-white [background:var(--accent-gradient)]' : 'border border-border',
              )}
            >
              {isDone ? '✓' : index + 1}
            </span>
            <span className={isDone ? 'text-text-h' : undefined}>{step}</span>
          </li>
        )
      })}
    </ol>
  )
}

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

        <ul className="grid gap-3 list-none m-0 mt-3 p-0 w-full">
          {HIGHLIGHTS.map((item) => (
            <li key={item.title} className="pl-3 border-l-2 border-accent-border">
              <p className="m-0 text-[13px] font-semibold text-text-h">{item.title}</p>
              <p className="m-0 text-xs leading-[1.5]">{item.text}</p>
            </li>
          ))}
        </ul>

        <p className="text-text text-[11px]">
          Running on Sepolia testnet contracts. No mainnet funds are used.
        </p>
      </div>

      <div
        className="flex flex-col gap-4 w-full max-w-[360px] mx-auto min-[900px]:mr-0 min-[900px]:ml-auto"
        aria-hidden="true"
      >
        <div className={PREVIEW_CARD}>
          <div className="flex items-center justify-between mb-4">
            <span className={PREVIEW_LABEL}>Send</span>
            <span className="text-[10px] text-accent bg-accent-bg border border-accent-border rounded-full py-0.5 px-2">
              Sepolia
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-text-h">250.00</span>
            <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-text-h">
              <span className="w-2 h-2 rounded-full bg-[#2775ca]" />
              USDC
            </span>
          </div>
          <div className="flex items-center justify-between mt-3 py-2 px-3 border border-border rounded-lg text-[13px]">
            <span className={PREVIEW_LABEL}>To</span>
            <span className="font-mono text-text-h">@alice</span>
          </div>
          <PreviewSteps steps={TRANSFER_STEPS} doneCount={2} />
        </div>

        <div className={PREVIEW_CARD}>
          <div className="flex items-center justify-between mb-4">
            <span className={PREVIEW_LABEL}>Supply to Aave</span>
            <span className="text-[10px] text-accent bg-accent-bg border border-accent-border rounded-full py-0.5 px-2">
              Sepolia
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-text-h">500.00</span>
            <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-text-h">
              <span className="w-2 h-2 rounded-full bg-[#2775ca]" />
              USDC
            </span>
          </div>
          <PreviewSteps steps={SUPPLY_STEPS} doneCount={1} />
        </div>

        <p className="text-[10px] text-text text-center m-0">Illustrative preview, not live data</p>
      </div>
    </section>
  )
}

export default HomePage
