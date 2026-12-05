import type { BadgeTone } from '#/ui/Badge'
import type { CacheEventType } from '#/features/sources/types'

interface EventAppearance {
  tone: BadgeTone
  label: string
}

export const eventAppearance: Record<CacheEventType, EventAppearance> = {
  HIT: { tone: 'green', label: 'Hit' },
  MISS: { tone: 'amber', label: 'Miss' },
  STALE: { tone: 'sky', label: 'Stale' },
  REFRESH: { tone: 'sky', label: 'Refresh' },
  PREFETCH: { tone: 'sky', label: 'Prefetch' },
  COALESCED: { tone: 'violet', label: 'Coalesced' },
  STORE: { tone: 'primary', label: 'Store' },
  EXPIRED: { tone: 'neutral', label: 'Expired' },
  EVICT: { tone: 'red', label: 'Evict' },
  INVALIDATE: { tone: 'primary', label: 'Invalidate' },
  THROTTLED: { tone: 'red', label: 'Throttled' },
  DENIED: { tone: 'red', label: 'Denied' },
  ERROR: { tone: 'red', label: 'Error' },
}
