import { formatMs, formatPercent } from '#/lib/format'
import type { SourceSummary } from '#/features/sources/types'
import { StatCard } from '#/ui/StatCard'

export function StatsGrid({ source }: { source?: SourceSummary }) {
  const counts = source?.stats.counts
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <StatCard
        label="Hit ratio"
        value={source ? formatPercent(source.stats.hitRatio) : '–'}
        hint={`${source?.stats.requests ?? 0} requests`}
        dotClassName="bg-primary"
      />
      <StatCard
        label="Hits"
        value={counts ? counts.HIT + counts.STALE : '–'}
        hint={counts ? `${counts.STALE} served stale` : undefined}
        dotClassName="bg-hit"
      />
      <StatCard
        label="Misses"
        value={counts?.MISS ?? '–'}
        hint="sent to the real fetcher"
        dotClassName="bg-miss"
      />
      <StatCard
        label="Coalesced"
        value={counts?.COALESCED ?? '–'}
        hint="joined in-flight calls"
        dotClassName="bg-coalesced"
      />
      <StatCard
        label="Avg. miss time"
        value={source ? formatMs(source.stats.avgMissMs) : '–'}
        hint="per request sent to the origin"
        dotClassName="bg-stale"
      />
      <StatCard
        label="Live entries"
        value={source?.entries ?? '–'}
        hint={
          counts
            ? `${counts.EXPIRED} expired · ${counts.EVICT} evicted`
            : undefined
        }
        dotClassName="bg-muted-foreground"
      />
    </div>
  )
}
