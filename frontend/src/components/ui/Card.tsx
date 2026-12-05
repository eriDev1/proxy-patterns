import type { ReactNode } from 'react'

interface CardProps {
  title?: string
  description?: string
  action?: ReactNode
  className?: string
  children: ReactNode
}

export function Card({
  title,
  description,
  action,
  className = '',
  children,
}: CardProps) {
  return (
    <section
      className={`bg-white rounded-2xl border border-zinc-200/80 shadow-xs ${className}`}
    >
      {title && (
        <header className="flex items-start justify-between gap-4 px-5 pt-5">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
            {description && (
              <p className="mt-0.5 text-xs text-zinc-500">{description}</p>
            )}
          </div>
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}
