import type { ReactNode } from 'react'
import { cn } from './cn'

interface CardProps {
  title?: string
  description?: string
  action?: ReactNode
  className?: string
  bodyClassName?: string
  children: ReactNode
}

export function Card({
  title,
  description,
  action,
  className,
  bodyClassName,
  children,
}: CardProps) {
  return (
    <section className={cn('rounded-lg border border-line bg-card', className)}>
      {title && (
        <header className="flex items-start justify-between gap-4 px-5 pt-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-foreground">{title}</h2>
            {description && (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          {action}
        </header>
      )}
      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </section>
  )
}
