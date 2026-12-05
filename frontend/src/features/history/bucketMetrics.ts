import type { MinuteMetrics } from './types'

export interface MetricsBucket {
  label: string
  served: number
  misses: number
}

export interface MetricsSummary {
  requests: number
  served: number
  misses: number
  hitRatio: number
  avgMissMs: number
}

const MINUTE_MS = 60_000

function timeLabel(at: number): string {
  return new Date(at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function bucketMetrics(
  rows: MinuteMetrics[],
  minutes: number,
  bucketMinutes: number,
  now: number,
): MetricsBucket[] {
  const bucketMs = bucketMinutes * MINUTE_MS
  const end = Math.floor(now / bucketMs) * bucketMs
  const count = Math.ceil(minutes / bucketMinutes)
  const buckets = Array.from({ length: count }, (_, index) => {
    const start = end - (count - 1 - index) * bucketMs
    return { start, label: timeLabel(start), served: 0, misses: 0 }
  })
  for (const row of rows) {
    const start = Math.floor(Date.parse(row.bucketStart) / bucketMs) * bucketMs
    const bucket = buckets.find((candidate) => candidate.start === start)
    if (!bucket) continue
    bucket.served += row.hits + row.stale + row.coalesced
    bucket.misses += row.misses
  }
  return buckets.map(({ label, served, misses }) => ({ label, served, misses }))
}

export function summarize(rows: MinuteMetrics[]): MetricsSummary {
  let served = 0
  let misses = 0
  let missTime = 0
  for (const row of rows) {
    served += row.hits + row.stale + row.coalesced
    misses += row.misses
    missTime += (row.avgMissMs ?? 0) * row.misses
  }
  const requests = served + misses
  return {
    requests,
    served,
    misses,
    hitRatio: requests === 0 ? 0 : served / requests,
    avgMissMs: misses === 0 ? 0 : missTime / misses,
  }
}
