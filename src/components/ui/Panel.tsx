import type { ElementType, ReactNode } from 'react'
import {
  cx,
  PANEL,
  PANEL_WIDE,
  PANEL_TITLE,
  PANEL_MESSAGE,
  PANEL_MESSAGE_ERROR,
  PANEL_MESSAGE_SUCCESS,
  PANEL_MESSAGE_WARNING,
} from './classNames'

interface PanelProps {
  as?: ElementType
  wide?: boolean
  className?: string
  children: ReactNode
}

export function Panel({ as: Tag = 'section', wide, className = '', children }: PanelProps) {
  return <Tag className={cx(PANEL, wide && PANEL_WIDE, className)}>{children}</Tag>
}

interface PanelTitleProps {
  children: ReactNode
}

export function PanelTitle({ children }: PanelTitleProps) {
  return <h2 className={PANEL_TITLE}>{children}</h2>
}

interface PanelMessageProps {
  variant?: 'warning' | 'error' | 'success'
  as?: ElementType
  role?: string
  className?: string
  children: ReactNode
}

export function PanelMessage({ variant, as: Tag = 'p', role, className = '', children }: PanelMessageProps) {
  const variantClass =
    variant === 'warning'
      ? PANEL_MESSAGE_WARNING
      : variant === 'error'
        ? PANEL_MESSAGE_ERROR
        : variant === 'success'
          ? PANEL_MESSAGE_SUCCESS
          : undefined

  return (
    <Tag className={cx(PANEL_MESSAGE, variantClass, className)} role={role}>
      {children}
    </Tag>
  )
}
