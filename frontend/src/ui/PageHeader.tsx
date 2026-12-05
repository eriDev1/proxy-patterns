import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

interface PageHeaderProps {
  icon: LucideIcon
  title: string
  description?: string
  count?: number
  actions?: ReactNode
}

export function PageHeader({
  icon: Icon,
  title,
  description,
  count,
  actions,
}: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700 shadow-xs">
          <Icon size={18} />
        </div>
        <div>
          <h1 className="flex items-baseline gap-2 text-xl font-semibold tracking-tight text-zinc-900">
            {title}
            {count !== undefined && (
              <span className="text-sm font-normal tabular-nums text-zinc-400">
                {count}
              </span>
            )}
          </h1>
          {description && (
            <p className="mt-0.5 text-sm text-zinc-500">{description}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}
