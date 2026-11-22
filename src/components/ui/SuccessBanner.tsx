interface SuccessBannerProps {
  title: string
  description?: string
  linkHref: string
  linkLabel: string
  linkAriaLabel: string
  className?: string
}

export function SuccessBanner({ title, description, linkHref, linkLabel, linkAriaLabel, className = '' }: SuccessBannerProps) {
  return (
    <div
      role="status"
      className={`success-banner mt-4 flex items-start gap-3 rounded-xl border border-accent-border bg-accent-bg p-4 ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-base font-bold text-white"
      >
        ✓
      </span>
      <div className="min-w-0">
        <p className="m-0 text-[15px] font-semibold text-text-h">{title}</p>
        {description && <p className="m-0 mt-1 text-[13px] text-text">{description}</p>}
        <a
          href={linkHref}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-block text-[13px] font-medium text-accent underline underline-offset-2"
          aria-label={linkAriaLabel}
        >
          {linkLabel}
        </a>
      </div>
    </div>
  )
}
