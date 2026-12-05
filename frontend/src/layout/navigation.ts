import {
  Activity,
  BellRing,
  BookMarked,
  Bookmark,
  Compass,
  FlaskConical,
  BookOpen,
  History,
  Layers,
  LayoutDashboard,
  Timer,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type AppPath =
  | '/'
  | '/library'
  | '/bookmarks'
  | '/reminders'
  | '/monitor'
  | '/chain'
  | '/lab'
  | '/events'
  | '/history'
  | '/benchmark'

export interface NavItem {
  to: AppPath
  label: string
  icon: LucideIcon
  description: string
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'App',
    items: [
      {
        to: '/',
        label: 'Discover',
        icon: Compass,
        description: 'Search the book catalogue',
      },
      {
        to: '/library',
        label: 'My library',
        icon: BookMarked,
        description: 'Books you saved, with status and rating',
      },
      {
        to: '/bookmarks',
        label: 'Bookmarks',
        icon: Bookmark,
        description: 'Pages you saved while reading',
      },
      {
        to: '/reminders',
        label: 'Reminders',
        icon: BellRing,
        description: 'Nudges to keep reading',
      },
    ],
  },
  {
    label: 'Under the hood',
    items: [
      {
        to: '/lab',
        label: 'Cache Lab',
        icon: FlaskConical,
        description: 'Fetch twice: 1.5 s becomes 1 ms',
      },
      {
        to: '/chain',
        label: 'Proxy Chain',
        icon: Layers,
        description: 'Every proxy layer, live, with its settings',
      },
      {
        to: '/monitor',
        label: 'Dashboard',
        icon: LayoutDashboard,
        description: 'Hits and misses across the app',
      },
      {
        to: '/events',
        label: 'Event log',
        icon: Activity,
        description: 'Every HIT and MISS as it happens',
      },
      {
        to: '/history',
        label: 'History',
        icon: History,
        description: 'Statistics saved in Supabase',
      },
      {
        to: '/benchmark',
        label: 'Benchmark',
        icon: Timer,
        description: 'The same workload with and without the cache',
      },
    ],
  },
]

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap(
  (group) => group.items,
)

export const BRAND_ICON = BookOpen
