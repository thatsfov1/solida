interface ErrorBannerProps {
  children: string
  className?: string
}

export function ErrorBanner({ children, className = '' }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className={`error-banner mt-4 flex items-start gap-3 rounded-xl border border-danger bg-danger/10 p-4 ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-danger text-base font-bold text-white"
      >
        !
      </span>
      <p className="m-0 min-w-0 text-[15px] font-semibold text-text-h">{children}</p>
    </div>
  )
}
