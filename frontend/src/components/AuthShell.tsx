import type { ReactNode } from 'react'
import { LibraryBig } from 'lucide-react'

interface AuthShellProps {
  title: string
  subtitle: string
  footer: ReactNode
  children: ReactNode
}

export function AuthShell({
  title,
  subtitle,
  footer,
  children,
}: AuthShellProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center justify-center gap-2 text-zinc-900">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-white">
            <LibraryBig size={18} />
          </div>
          <span className="text-lg font-semibold tracking-tight">eLibrary</span>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-7 shadow-sm">
          <h1 className="text-lg font-semibold tracking-tight text-zinc-900">
            {title}
          </h1>
          <p className="mb-6 mt-1 text-sm text-zinc-500">{subtitle}</p>
          {children}
        </div>
        <p className="mt-6 text-center text-sm text-zinc-500">{footer}</p>
      </div>
    </div>
  )
}
