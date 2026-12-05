import type { Layer, SourceDescription } from './types'

export type SourceSummary = ReturnType<typeof summarize>

const EMPTY: Layer = { kind: '', label: '', stats: {}, settings: [] }

function setting(layer: Layer, key: string): number | string | undefined {
  return layer.settings.find((candidate) => candidate.key === key)?.value
}

export function summarize(source: SourceDescription) {
  const find = (kind: string, label?: string) =>
    source.layers.find(
      (layer) => layer.kind === kind && (!label || layer.label === label),
    ) ?? EMPTY
  const cache = find('CacheProxy')
  const limit = find('RateLimitProxy')
  const edgeMetrics = find('MetricsProxy', 'edge').stats
  const originMetrics = find('MetricsProxy', 'origin').stats
  const stat = (key: string) => cache.stats[key] ?? 0
  return {
    ...source,
    requests: stat('requests'),
    hits: stat('hits'),
    stale: stat('stale'),
    coalesced: stat('coalesced'),
    misses: stat('misses'),
    entries: stat('entries'),
    hitRatio: stat('hitRatio'),
    avgMissMs: stat('avgMissMs'),
    edgeMetrics,
    originMetrics,
    saved: Math.max(0, (edgeMetrics.calls ?? 0) - (originMetrics.calls ?? 0)),
    tokens: limit.stats.tokens ?? 0,
    throttled: limit.stats.throttled ?? 0,
    ttlMs: Number(setting(cache, 'ttlMs') ?? 0),
    maxEntries: Number(setting(cache, 'maxEntries') ?? 0),
    evictionPolicy: String(setting(cache, 'evictionPolicy') ?? 'lru'),
    burst: Number(setting(limit, 'burst') ?? 0),
    delayMs: Number(setting(find('LatencyProxy'), 'delayMs') ?? 0),
  }
}
