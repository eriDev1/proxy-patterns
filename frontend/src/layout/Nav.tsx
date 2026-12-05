import { Link, useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Gauge, LibraryBig, LogOut } from 'lucide-react'
import { signOut } from '#/lib/auth'
import { useSessionQuery } from '#/lib/sessionQuery'
import { queryKeys } from '#/lib/queryKeys'
import { Badge } from './ui/Badge'

type NavPath =
  | '/books'
  | '/members'
  | '/borrows'
  | '/borrow'
  | '/my-history'
  | '/cache'

interface NavItem {
  to: NavPath
  label: string
  roles: ReadonlyArray<'staff' | 'member'>
}

const NAV_ITEMS: NavItem[] = [
  { to: '/books', label: 'Books', roles: ['staff', 'member'] },
  { to: '/members', label: 'Members', roles: ['staff'] },
  { to: '/borrows', label: 'Borrows', roles: ['staff'] },
  { to: '/borrow', label: 'Borrow', roles: ['member'] },
  { to: '/my-history', label: 'My history', roles: ['member'] },
]

export function Nav() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { session, role } = useSessionQuery()

  async function handleSignOut() {
    await signOut()
    await queryClient.invalidateQueries({ queryKey: queryKeys.session })
    navigate({ to: '/login' })
  }

  if (!session || !role) return null

  return (
    <nav className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-8">
          <Link to="/books" className="flex items-center gap-2 text-zinc-900">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-white">
              <LibraryBig size={15} />
            </span>
            <span className="font-semibold tracking-tight">eLibrary</span>
          </Link>
          <div className="flex items-center gap-1">
            {NAV_ITEMS.filter((item) => item.roles.includes(role)).map(
              (item) => (
                <NavLink key={item.to} to={item.to}>
                  {item.label}
                </NavLink>
              ),
            )}
            <NavLink to="/cache">
              <Gauge size={14} />
              Cache Lab
            </NavLink>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-zinc-500 sm:block">
            {session.user.email}
          </span>
          <Badge
            tone={role === 'staff' ? 'violet' : 'indigo'}
            className="capitalize"
          >
            {role}
          </Badge>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign out"
            className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </nav>
  )
}

function NavLink({ to, children }: { to: NavPath; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      activeProps={{ className: 'bg-zinc-100 text-zinc-900' }}
      inactiveProps={{ className: 'text-zinc-500 hover:text-zinc-900' }}
      className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors"
    >
      {children}
    </Link>
  )
}
