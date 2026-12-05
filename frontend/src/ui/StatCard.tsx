import type { ReactNode } from 'react'
import { cn } from './cn'

interface StatCardProps {
  label: string
  value: ReactNode
  hint?: ReactNode
  dotClassName?: string
}

export function StatCard({
  label,
  value,
  hint,
  dotClassName = 'bg-muted-foreground',
}: StatCardProps) {
  return (
    <section className="rounded-lg border border-line bg-card px-5 py-4">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <span className={cn('size-2 rounded-full', dotClassName)} />
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </section>
  )
}
