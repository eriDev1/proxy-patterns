import {
  Activity,
  BookMarked,
  Compass,
  FlaskConical,
  Gauge,
  History,
  Layers,
  LayoutDashboard,
  Timer,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type AppPath =
  | '/'
  | '/library'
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
    label: 'Library',
    items: [
      {
        to: '/',
        label: 'Discover',
        icon: Compass,
        description: 'Search Open Library',
      },
      {
        to: '/library',
        label: 'Library',
        icon: BookMarked,
        description: 'Your books, synced with Open Library',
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
        description: 'Every layer, its counters and settings',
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
        description: 'Live events and saved history',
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
    ],
  },
]

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap(
  (group) => group.items,
)

export const BRAND_ICON = Gauge
