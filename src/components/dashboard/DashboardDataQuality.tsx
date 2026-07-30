import { Panel } from '../ui/Panel'
import { PANEL_TITLE_INLINE } from '../ui/classNames'

// Collapsed by default: these are general, always-true methodology notes,
// not a live warning. A yield figure that's unavailable right now still
// shows its specific reason inline in Token Positions - this section never
// replaces that, it's just the reference for how the numbers work.
function DashboardDataQuality() {
  return (
    <Panel as="details" wide className="group">
      <summary className="flex cursor-pointer select-none list-none items-center justify-between gap-3 py-1 rounded-lg [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2">
        <h2 className={PANEL_TITLE_INLINE}>Data quality</h2>
        <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-180">
          ⌄
        </span>
      </summary>

      <ul className="mt-4 flex flex-col gap-2 text-[12px] text-text list-disc list-inside">
        <li>
          Estimated yield is current aToken balance minus net principal from verified supply/withdraw
          events - it needs complete, reliable Aave history to be shown at all.
        </li>
        <li>
          An aToken transfer outside of supply/withdraw, or incomplete indexer history, can make
          event-derived yield inaccurate; it's marked unavailable rather than guessed whenever that
          can&apos;t be ruled out.
        </li>
        <li>Nominal totals assume each stablecoin holds its $1 peg - this app has no live price feed.</li>
        <li>History may be truncated if the configured source reaches its event limit, which can make net principal (and yield) unavailable until resolved.</li>
      </ul>
    </Panel>
  )
}

export default DashboardDataQuality
