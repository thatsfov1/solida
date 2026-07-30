import type { ReactNode } from 'react'
import { Panel, PanelTitle, PanelMessage } from './Panel'

interface EmptyStateProps {
  title: string
  description?: ReactNode
  action?: ReactNode
}

function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <Panel>
      <PanelTitle>{title}</PanelTitle>
      {description && <PanelMessage>{description}</PanelMessage>}
      {action && <div className="mt-4">{action}</div>}
    </Panel>
  )
}

export default EmptyState
