import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  description?: ReactNode
}

function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <div className="mt-6">
      <h1 className="text-xl tracking-[0.02em]">{title}</h1>
      {description && <p className="mt-2 text-[13px] text-text max-w-[680px]">{description}</p>}
    </div>
  )
}

export default PageHeader
