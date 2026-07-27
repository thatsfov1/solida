import type { ReactNode } from 'react'
import './Panel.css'
import './EmptyState.css'

interface EmptyStateProps {
  title: string
  description?: ReactNode
  action?: ReactNode
}

function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <section className="panel">
      <h2 className="panel-title">{title}</h2>
      {description && <p className="panel-message">{description}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </section>
  )
}

export default EmptyState
