import type { Outcome } from '#/features/sources/measureRequest'

export const outcomeBarClass: Record<Outcome, string> = {
  HIT: 'bg-hit',
  MISS: 'bg-miss',
  STALE: 'bg-stale',
  COALESCED: 'bg-coalesced',
}
