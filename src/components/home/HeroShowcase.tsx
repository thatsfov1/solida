import { useState, type ReactNode } from 'react'
import { cx } from '../ui/classNames'

// Vertical distance between neighbouring cards; card height is CARD_HEIGHT.
const SLOT = 256
const CARD_HEIGHT = 232

const LABEL = 'text-[10px] uppercase tracking-[0.06em] text-text'
const NETWORK_CHIP =
  'text-[10px] text-accent bg-accent-bg border border-accent-border rounded-full py-0.5 px-2'

function CardHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <span className={LABEL}>{title}</span>
      <span className={NETWORK_CHIP}>Sepolia</span>
    </div>
  )
}

function Token({ symbol, dotClass }: { symbol: string; dotClass: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-text-h">
      <span className={cx('w-2 h-2 rounded-full shrink-0', dotClass)} />
      {symbol}
    </span>
  )
}

function Steps({ steps, doneCount }: { steps: string[]; doneCount: number }) {
  return (
    <ol className="flex flex-col gap-1 list-none m-0 mt-3 p-0">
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

const ACTIVITY = [
  { glyph: '↓', label: 'Received', amount: '+120.00 USDC' },
  { glyph: '↑', label: 'Sent', amount: '-250.00 USDC' },
  { glyph: '↑', label: 'Aave supply', amount: '500.00 USDC' },
  { glyph: '↓', label: 'Aave withdrawal', amount: '100.00 DAI' },
]

const BALANCES = [
  { symbol: 'USDC', amount: '6,200.00', dotClass: 'bg-[#2775ca]' },
  { symbol: 'USDT', amount: '3,140.50', dotClass: 'bg-[#26a17b]' },
  { symbol: 'DAI', amount: '3,139.82', dotClass: 'bg-[#f4b731]' },
]

const SLIDES: { id: string; label: string; content: ReactNode }[] = [
  {
    id: 'send',
    label: 'Send to someone',
    content: (
      <>
        <CardHeader title="Send to someone" />
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-semibold text-text-h">250.00</span>
          <Token symbol="USDC" dotClass="bg-[#2775ca]" />
        </div>
        <div className="flex items-center justify-between mt-2 py-1.5 px-3 border border-border rounded-lg text-[13px]">
          <span className={LABEL}>To</span>
          <span className="font-mono text-text-h">@alice</span>
        </div>
        <Steps steps={['Enter recipient', 'Review amount', 'Confirm in wallet']} doneCount={2} />
      </>
    ),
  },
  {
    id: 'supply',
    label: 'Supply to Aave',
    content: (
      <>
        <CardHeader title="Supply to Aave" />
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-semibold text-text-h">500.00</span>
          <Token symbol="USDC" dotClass="bg-[#2775ca]" />
        </div>
        <div className="flex items-center justify-between mt-2 py-1.5 px-3 border border-border rounded-lg text-[13px]">
          <span className={LABEL}>Into</span>
          <span className="font-semibold text-text-h">Aave v3 Pool</span>
        </div>
        <Steps steps={['Approve USDC', 'Confirm supply', 'Confirmed on Sepolia']} doneCount={1} />
      </>
    ),
  },
  {
    id: 'activity',
    label: 'Activity',
    content: (
      <>
        <CardHeader title="Activity" />
        <ul className="flex flex-col justify-between flex-1 list-none m-0 p-0">
          {ACTIVITY.map((row) => (
            <li key={row.label} className="flex items-center gap-2 text-[13px] text-text-h">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full text-xs text-accent bg-accent-bg border border-accent-border">
                {row.glyph}
              </span>
              <span className="font-semibold">{row.label}</span>
              <span className="ml-auto font-mono text-text">{row.amount}</span>
            </li>
          ))}
        </ul>
      </>
    ),
  },
  {
    id: 'wallet',
    label: 'Wallet balances',
    content: (
      <>
        <CardHeader title="Wallet balances" />
        <div className="flex items-baseline justify-between mb-3">
          <span className="text-2xl font-semibold text-text-h">$12,480.32</span>
          <span className={LABEL}>Total</span>
        </div>
        <ul className="flex flex-col justify-between flex-1 list-none m-0 p-0">
          {BALANCES.map((token) => (
            <li key={token.symbol} className="flex items-center gap-2">
              <Token symbol={token.symbol} dotClass={token.dotClass} />
              <span className="ml-auto font-mono text-[13px] text-text">{token.amount}</span>
            </li>
          ))}
        </ul>
      </>
    ),
  },
]

// Decorative vertical "roulette": one full-colour card in the middle, its
// neighbours dimmed above and below. The previews are illustrative (hidden
// from assistive tech); the dots beside them switch between the four.
function HeroShowcase() {
  const [active, setActive] = useState(0)

  return (
    <div className="flex items-center gap-4 w-full max-w-[392px] mx-auto min-[900px]:mr-0 min-[900px]:ml-auto">
    <div
      className="relative flex-1 min-w-0 h-[640px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_22%,black_78%,transparent)]"
      aria-hidden="true"
    >
      {SLIDES.map((slide, index) => {
        // -1 above, 0 active, 1 below; 2 waits out of sight before re-entering.
        const offset = ((index - active + 1 + SLIDES.length) % SLIDES.length) - 1
        const isActive = offset === 0
        const isVisible = offset <= 1
        return (
          <div
            key={slide.id}
            className={cx(
              'absolute left-0 right-0 top-1/2 p-5 overflow-hidden border rounded-lg bg-surface transition-all duration-700 ease-in-out',
              isActive
                ? 'border-accent-border shadow-[0_24px_48px_-20px_rgba(166,63,251,0.45)]'
                : 'border-border shadow-[0_12px_24px_-16px_rgba(20,8,30,0.35)]',
            )}
            style={{
              height: CARD_HEIGHT,
              marginTop: -CARD_HEIGHT / 2,
              transform: `translateY(${offset * SLOT}px) scale(${isActive ? 1 : 0.88})`,
              opacity: isActive ? 1 : isVisible ? 0.45 : 0,
              filter: isActive ? 'none' : 'blur(0.5px)',
              zIndex: isActive ? 2 : 1,
            }}
          >
            <div className="flex flex-col h-full">{slide.content}</div>
          </div>
        )
      })}
    </div>
      <div className="flex flex-col gap-3" role="group" aria-label="Preview">
        {SLIDES.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            className={cx(
              'w-2 p-0 rounded-full border-none cursor-pointer transition-all duration-300 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2',
              index === active ? 'h-5 [background:var(--accent-gradient)]' : 'h-2 bg-border hover:bg-accent-border',
            )}
            aria-label={`Show ${slide.label}`}
            aria-current={index === active}
            onClick={() => setActive(index)}
          />
        ))}
      </div>
    </div>
  )
}

export default HeroShowcase
