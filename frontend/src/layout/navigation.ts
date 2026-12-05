import {
  Activity,
  BookMarked,
  BookOpen,
  Compass,
  FlaskConical,
  Gauge,
  History,
  Layers,
  LayoutDashboard,
  SlidersHorizontal,
  Timer,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type AppPath =
  | '/'
  | '/list'
  | '/books'
  | '/monitor'
  | '/chain'
  | '/lab'
  | '/events'
  | '/history'
  | '/benchmark'
  | '/settings'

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
    label: 'Library',
    items: [
      {
        to: '/',
        label: 'Discover',
        icon: Compass,
        description: 'Search Open Library',
      },
      {
        to: '/list',
        label: 'Reading list',
        icon: BookMarked,
        description: 'Books you saved',
      },
      {
        to: '/books',
        label: 'Catalogue',
        icon: BookOpen,
        description: 'Books in Supabase',
      },
    ],
  },
  {
    label: 'Proxy',
    items: [
      {
        to: '/monitor',
        label: 'Dashboard',
        icon: LayoutDashboard,
        description: 'Live statistics for every proxy chain',
      },
      {
        to: '/chain',
        label: 'Proxy Chain',
        icon: Layers,
        description: 'The proxy layers and their counters',
      },
      {
        to: '/lab',
        label: 'Cache Lab',
        icon: FlaskConical,
        description: 'Send requests, see hits and misses',
      },
      {
        to: '/events',
        label: 'Event stream',
        icon: Activity,
        description: 'Every cache event, live',
      },
    ],
  },
  {
    label: 'Analysis',
    items: [
      {
        to: '/history',
        label: 'History',
        icon: History,
        description: 'Saved metrics, keys, runs and changes',
      },
      {
        to: '/benchmark',
        label: 'Benchmark',
        icon: Timer,
        description: 'Same workload with and without the proxy',
      },
      {
        to: '/settings',
        label: 'Settings',
        icon: SlidersHorizontal,
        description: 'TTL, eviction, stale window, rate limit',
      },
    ],
  },
]

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap(
  (group) => group.items,
)

export const BRAND_ICON = Gauge
