import { formatMs, formatPercent } from '#/lib/format'
import type { SourceSummary } from '#/features/sources/summarize'
import { StatCard } from '#/ui/StatCard'

export function StatsGrid({ source }: { source?: SourceSummary }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <StatCard
        label="Hit ratio"
        value={source ? formatPercent(source.hitRatio) : '–'}
        hint={`${source?.requests ?? 0} requests`}
        dotClassName="bg-primary"
      />
      <StatCard
        label="Hits"
        value={source ? source.hits + source.stale : '–'}
        hint={source ? `${source.stale} served stale` : undefined}
        dotClassName="bg-hit"
      />
      <StatCard
        label="Misses"
        value={source?.misses ?? '–'}
        hint="sent to the real fetcher"
        dotClassName="bg-miss"
      />
      <StatCard
        label="Coalesced"
        value={source?.coalesced ?? '–'}
        hint="joined in-flight calls"
        dotClassName="bg-coalesced"
      />
      <StatCard
        label="Avg. miss time"
        value={source ? formatMs(source.avgMissMs) : '–'}
        hint="per request sent to the origin"
        dotClassName="bg-stale"
      />
      <StatCard
        label="Live entries"
        value={source?.entries ?? '–'}
        hint={source ? `of ${source.maxEntries} max` : undefined}
        dotClassName="bg-muted-foreground"
      />
    </div>
  )
}
