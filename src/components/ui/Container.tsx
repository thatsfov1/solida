import type { ReactNode } from 'react'
import { cx, CONTAINER } from './classNames'

interface ContainerProps {
  className?: string
  children: ReactNode
}

export function Container({ className = '', children }: ContainerProps) {
  return <div className={cx(CONTAINER, className)}>{children}</div>
}
