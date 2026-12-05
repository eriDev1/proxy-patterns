import {
  Activity,
  BookOpen,
  FlaskConical,
  Gauge,
  Layers,
  LayoutDashboard,
  Library,
  SlidersHorizontal,
  Timer,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type AppPath =
  | '/'
  | '/lab'
  | '/chain'
  | '/benchmark'
  | '/books'
  | '/openlibrary'
  | '/events'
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
    label: 'Overview',
    items: [
      {
        to: '/',
        label: 'Dashboard',
        icon: LayoutDashboard,
        description: 'Live KPIs across every cached source',
      },
    ],
  },
  {
    label: 'Proxy',
    items: [
      {
        to: '/lab',
        label: 'Cache Lab',
        icon: FlaskConical,
        description: 'Send requests and watch hits and misses',
      },
      {
        to: '/chain',
        label: 'Proxy Chain',
        icon: Layers,
        description: 'Every proxy layer with live counters',
      },
      {
        to: '/benchmark',
        label: 'Benchmark',
        icon: Timer,
        description: 'Load test with and without the proxy',
      },
    ],
  },
  {
    label: 'Sources',
    items: [
      {
        to: '/books',
        label: 'Book catalogue',
        icon: BookOpen,
        description: 'Supabase books behind the CacheProxy',
      },
      {
        to: '/openlibrary',
        label: 'Open Library',
        icon: Library,
        description: 'Search the public openlibrary.org API',
      },
    ],
  },
  {
    label: 'Monitoring',
    items: [
      {
        to: '/events',
        label: 'Event stream',
        icon: Activity,
        description: 'Live cache events over Server-Sent Events',
      },
      {
        to: '/settings',
        label: 'Settings',
        icon: SlidersHorizontal,
        description: 'TTL, eviction, stale window, rate limits',
      },
    ],
  },
]

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap(
  (group) => group.items,
)

export const BRAND_ICON = Gauge
