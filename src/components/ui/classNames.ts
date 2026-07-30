export function cx(...classes: Array<string | false | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

export const CONTAINER = 'w-full max-w-[1320px] mx-auto px-5 md:px-8 xl:px-12'

export const PAGE_GRID = 'grid grid-cols-1 items-start gap-6 mt-6 [&>section]:mt-0'
export const PAGE_GRID_SIDEBAR = 'lg:grid-cols-[minmax(280px,340px)_1fr]'
export const PAGE_GRID_SIDEBAR_END = 'lg:grid-cols-[1fr_minmax(280px,340px)]'

export const TABLE_SCROLL = 'w-full overflow-x-auto'

const BTN_BASE =
  'inline-block [font:inherit] tracking-[0.03em] uppercase no-underline rounded-lg cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2'

export const BTN = cx(BTN_BASE, 'text-[13px] py-[9px] px-4 border-none text-white [background:var(--accent-gradient)]')

export const BTN_OUTLINE = cx(
  BTN_BASE,
  'text-[13px] py-2 px-[15px] border border-accent-border text-accent bg-transparent hover:bg-accent-bg',
)

export const BTN_GHOST = cx(
  BTN_BASE,
  'text-xs py-[3px] px-2.5 border border-transparent text-accent bg-accent-bg hover:border-accent-border',
)

export const BTN_TOGGLE = cx(
  BTN_BASE,
  'flex-1 text-[13px] py-2 px-3.5 text-text bg-transparent border border-border',
)
export const BTN_TOGGLE_ACTIVE = 'text-accent bg-accent-bg border-transparent'

export function btnToggleClass(isActive: boolean): string {
  return cx(BTN_TOGGLE, isActive && BTN_TOGGLE_ACTIVE)
}

export const BTN_ROW = 'flex gap-2 max-w-[420px] mb-4'

export const PANEL = 'w-full max-w-[560px] mt-6 p-5 border border-border rounded-lg bg-surface'
export const PANEL_WIDE = 'max-w-none'

const PANEL_TITLE_BASE = 'text-sm uppercase tracking-[0.06em] pl-2.5 border-l-[3px] [border-image:var(--accent-gradient)_1]'
export const PANEL_TITLE = cx(PANEL_TITLE_BASE, 'mb-4')
// Same heading style, no bottom margin - for headings used inline in a flex
// row (e.g. a <summary> row) rather than stacked above following content.
export const PANEL_TITLE_INLINE = PANEL_TITLE_BASE

export const PANEL_MESSAGE = 'text-[13px] m-0'
export const PANEL_MESSAGE_WARNING = 'text-warning'
export const PANEL_MESSAGE_ERROR = 'text-danger flex items-center gap-2 mb-3'
export const PANEL_MESSAGE_SUCCESS = 'text-text-h mt-3'

export const TRANSACTION_SUMMARY = 'mb-4 p-3 border border-border rounded-lg bg-bg'
export const TRANSACTION_SUMMARY_TITLE = 'mb-2 text-text text-[11px] uppercase tracking-[0.05em]'
export const TRANSACTION_SUMMARY_ROW = 'flex justify-between gap-4 mt-1.5 text-text text-xs'
export const TRANSACTION_SUMMARY_ROW_STRONG =
  'text-text-h font-mono font-medium [overflow-wrap:anywhere] text-right'

export const TRANSACTION_PROGRESS = 'grid grid-cols-2 gap-2 mb-4'
export const TRANSACTION_PROGRESS_STEP = 'min-h-[42px] py-2 px-2.5 border border-border rounded-lg text-text text-[11px]'
export const TRANSACTION_PROGRESS_STEP_ACTIVE = 'border-accent-border text-accent bg-accent-bg'
export const TRANSACTION_PROGRESS_STEP_COMPLETE = 'text-text-h'

export const TABLE = 'w-full border-collapse text-[13px]'
export const TABLE_TH = 'text-left font-medium text-text py-1.5 border-b border-border'
export const TABLE_TD = 'py-3 border-b border-border'
export const TABLE_TR_LAST = '[&:last-child>td]:border-b-0'

export const AMOUNT = 'text-right text-text-h'
export const AMOUNT_MUTED = 'italic text-xs text-text'

export const FIELD = 'flex flex-col gap-1.5 text-[13px] mb-3.5'
export const FIELD_LABEL = 'text-text'
export const FIELD_LABEL_ROW = 'flex items-center justify-between gap-3'
export const FIELD_INPUT =
  'py-2 px-2.5 rounded-lg border border-border bg-bg text-text-h focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:opacity-50'
export const FIELD_CHECKBOX_LABEL = 'flex items-center gap-2'
export const FIELD_ERROR = 'text-xs text-danger m-0'

// A visually prominent variant of FIELD_INPUT for the one or two numeric
// entry points that should read as the page's primary value (e.g. a
// transfer amount) rather than a regular form field.
export const AMOUNT_INPUT =
  'flex-1 min-w-0 text-2xl md:text-3xl font-mono font-semibold text-text-h bg-bg border border-border rounded-lg px-3 py-2 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:opacity-50'

export const HINT = 'text-[11px] text-text mb-3'
export const NOTE = 'text-[11px] text-text mt-4'

export const RECIPIENT_BADGE = 'inline-block text-[10px] uppercase tracking-[0.04em] py-px px-1.5 rounded-lg text-accent bg-accent-bg'
export const RECIPIENT_BADGE_ADDRESS = 'text-text bg-bg border border-border'
export const RECIPIENT_RESOLVED_ADDRESS = 'font-mono text-text-h'
