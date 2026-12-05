import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { BookOpen, Gauge, Layers } from 'lucide-react'

export function Nav() {
  return (
    <nav className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-2 text-zinc-900">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-white">
            <Layers size={15} />
          </span>
          <span className="font-semibold tracking-tight">Caching Proxy</span>
        </Link>
        <div className="flex items-center gap-1">
          <NavLink to="/">
            <Gauge size={14} />
            Cache Lab
          </NavLink>
          <NavLink to="/books">
            <BookOpen size={14} />
            Catalogue
          </NavLink>
        </div>
      </div>
    </nav>
  )
}

function NavLink({
  to,
  children,
}: {
  to: '/' | '/books'
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      activeOptions={{ exact: true }}
      activeProps={{ className: 'bg-zinc-100 text-zinc-900' }}
      inactiveProps={{ className: 'text-zinc-500 hover:text-zinc-900' }}
      className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors"
    >
      {children}
    </Link>
  )
}
