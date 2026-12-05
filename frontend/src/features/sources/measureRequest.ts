import { timed } from '#/lib/timed'
import { sourcesApi } from './api'
import type { CacheEvent, SourceName } from './types'

export type Outcome = 'HIT' | 'MISS' | 'STALE' | 'COALESCED'

export type OutcomeCounts = Record<Outcome, number>

export interface MeasuredRequest<T> {
  result: T
  elapsedMs: number
  outcomes: OutcomeCounts
}

const OUTCOMES: readonly Outcome[] = ['HIT', 'MISS', 'STALE', 'COALESCED']

function isOutcome(type: string): type is Outcome {
  return (OUTCOMES as readonly string[]).includes(type)
}

function countOutcomes(events: CacheEvent[]): OutcomeCounts {
  const counts: OutcomeCounts = { HIT: 0, MISS: 0, STALE: 0, COALESCED: 0 }
  for (const event of events) {
    if (isOutcome(event.type)) counts[event.type] += 1
  }
  return counts
}

export function primaryOutcome(outcomes: OutcomeCounts): Outcome {
  if (outcomes.MISS > 0) return 'MISS'
  if (outcomes.STALE > 0) return 'STALE'
  if (outcomes.HIT > 0) return 'HIT'
  return 'COALESCED'
}

export async function measureRequest<T>(
  source: SourceName,
  task: () => Promise<T>,
): Promise<MeasuredRequest<T>> {
  const latest = await sourcesApi.recentEvents({ source, limit: 1 })
  const after = latest.at(0)?.id ?? 0
  const { result, elapsedMs } = await timed(task)
  const events = await sourcesApi.recentEvents({ after, source })
  return { result, elapsedMs, outcomes: countOutcomes(events) }
}
