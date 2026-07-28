import { useEffect, useState } from 'react'
import './CopyButton.css'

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
      <button
        type="button"
        className={`copy-button ${className}`.trim()}
        onClick={handleCopy}
        aria-label={feedback}
        title={feedback}
      >
        <span aria-hidden="true">{status === 'copied' ? 'Copied' : 'Copy'}</span>
      </button>
      <span className="sr-only" aria-live="polite">
        {status === 'idle' ? '' : feedback}
      </span>
    </>
  )
}

export default CopyButton
