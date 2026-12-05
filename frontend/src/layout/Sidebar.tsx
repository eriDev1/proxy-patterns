import { Link } from '@tanstack/react-router'
import { LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { readSignedInEmail } from '#/features/auth/session'
import { useAuth } from '#/features/auth/useAuth'
import { cn } from '#/ui/cn'
import { BRAND_ICON, NAV_GROUPS } from './navigation'
import type { NavItem } from './navigation'

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const Brand = BRAND_ICON
  const { logout } = useAuth()
  const email = readSignedInEmail()
  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-background transition-[width] duration-150 ease-out lg:flex',
        collapsed ? 'w-14' : 'w-56',
      )}
    >
      <div
        className={cn(
          'flex items-center gap-1',
          collapsed ? 'flex-col px-2 py-2' : 'h-12 justify-between pr-2 pl-3',
        )}
      >
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2 text-foreground"
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground">
            <Brand size={15} />
          </span>
          {!collapsed && (
            <span className="truncate text-sm font-semibold">Bookshelf</span>
          )}
        </Link>
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title="Toggle sidebar ( [ )"
          className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-paper hover:text-foreground"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" />
          ) : (
            <PanelLeftClose className="size-4" />
          )}
        </button>
      </div>

      <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-2 py-2">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            {collapsed ? (
              <span className="mx-auto mb-1 h-px w-6 bg-line" />
            ) : (
              <span className="px-2.5 pb-1 text-[13px] text-muted-foreground">
                {group.label}
              </span>
            )}
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <SidebarLink item={item} collapsed={collapsed} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div
        className={cn(
          'flex items-center gap-2 border-t border-line py-3 text-xs',
          collapsed ? 'justify-center px-2' : 'pr-2 pl-3',
        )}
      >
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <div className="text-muted-foreground">Signed in as</div>
            <div className="truncate font-medium text-foreground">{email}</div>
          </div>
        )}
        <button
          type="button"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
          aria-label="Sign out"
          title="Sign out"
          className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-paper hover:text-foreground"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </aside>
  )
}

function SidebarLink({
  item,
  collapsed,
}: {
  item: NavItem
  collapsed: boolean
}) {
  const Icon = item.icon
  return (
    <Link
      to={item.to}
      title={collapsed ? item.label : undefined}
      activeOptions={{ exact: true }}
      className={cn(
        'group flex h-9 items-center gap-2.5 rounded-md text-sm font-medium transition-colors duration-150',
        collapsed ? 'justify-center' : 'px-2.5',
      )}
      activeProps={{
        className: 'bg-primary-subtle text-primary [&_svg]:text-primary',
      }}
      inactiveProps={{ className: 'text-foreground hover:bg-paper' }}
    >
      <Icon className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  )
}
