import type { BadgeTone } from '#/components/ui/Badge'
import type { CacheEventType } from '#/lib/types'

interface EventAppearance {
  tone: BadgeTone
  label: string
}

export const eventAppearance: Record<CacheEventType, EventAppearance> = {
  HIT: { tone: 'green', label: 'Hit' },
  MISS: { tone: 'amber', label: 'Miss' },
  COALESCED: { tone: 'violet', label: 'Coalesced' },
  STORE: { tone: 'sky', label: 'Store' },
  EXPIRED: { tone: 'neutral', label: 'Expired' },
  EVICT: { tone: 'red', label: 'Evict' },
  INVALIDATE: { tone: 'indigo', label: 'Invalidate' },
}
