import type { ReactNode } from 'react'

interface StatCardProps {
  label: string
  value: ReactNode
  hint?: string
  accent?: string
}

export function StatCard({
  label,
  value,
  hint,
  accent = 'bg-zinc-300',
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-xs">
      <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
        <span className={`h-1.5 w-1.5 rounded-full ${accent}`} />
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-zinc-900">
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-zinc-400">{hint}</div>}
    </div>
  )
}
