import { useEffect, useState } from 'react'
import { cx } from './classNames'
import { Tooltip } from './Tooltip'

interface CopyButtonProps {
  value: string
  label: string
  className?: string
}

async function copyToClipboard(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value)
    return
  }

  const textarea = document.createElement('textarea')
  textarea.value = value
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.append(textarea)
  textarea.select()
  document.execCommand('copy')
  textarea.remove()
}

function CopyButton({ value, label, className = '' }: CopyButtonProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle')

  useEffect(() => {
    if (status === 'idle') return

    const timeout = window.setTimeout(() => setStatus('idle'), 1600)
    return () => window.clearTimeout(timeout)
  }, [status])

  async function handleCopy() {
    try {
      await copyToClipboard(value)
      setStatus('copied')
    } catch {
      setStatus('error')
    }
  }

  const feedback =
    status === 'copied' ? `${label} copied` : status === 'error' ? `Could not copy ${label}` : `Copy ${label}`

  return (
    <>
      <Tooltip content={feedback}>
        <button
          type="button"
          className={cx(
            'min-h-[28px] py-[3px] px-2 border border-border rounded-md text-text bg-bg [font:inherit] text-[11px] cursor-pointer hover:text-accent hover:border-accent-border focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2',
            className,
          )}
          onClick={handleCopy}
          aria-label={feedback}
        >
          <span aria-hidden="true">{status === 'copied' ? 'Copied' : 'Copy'}</span>
        </button>
      </Tooltip>
      <span className="sr-only" aria-live="polite">
        {status === 'idle' ? '' : feedback}
      </span>
    </>
  )
}

export default CopyButton
