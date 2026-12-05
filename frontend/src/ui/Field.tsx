import type { ReactNode } from 'react'

export const inputClass =
  'w-full h-8 rounded-md border border-line-secondary bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground transition-shadow focus:outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10'

interface FieldProps {
  label: string
  hint?: string
  error?: string
  children: ReactNode
}

export function Field({ label, hint, error, children }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
      </span>
      {children}
      {hint && !error && (
        <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>
      )}
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  )
}
