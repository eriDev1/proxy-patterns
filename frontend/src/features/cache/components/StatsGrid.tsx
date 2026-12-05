import { StatCard } from '#/components/ui/StatCard'
import { formatMs, formatPercent } from '#/lib/format'
import type { CacheStats } from '#/lib/types'

interface StatsGridProps {
  stats?: CacheStats
  entryCount: number
}

export function StatsGrid({ stats, entryCount }: StatsGridProps) {
  const counts = stats?.counts
  const requests = counts ? counts.HIT + counts.MISS + counts.COALESCED : 0

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <StatCard
        label="Hit ratio"
        value={stats ? formatPercent(stats.hitRatio) : '–'}
        hint={`${requests} requests`}
        accent="bg-zinc-900"
      />
      <StatCard
        label="Hits"
        value={counts?.HIT ?? '–'}
        hint="served from memory"
        accent="bg-emerald-500"
      />
      <StatCard
        label="Misses"
        value={counts?.MISS ?? '–'}
        hint="sent to the fetcher"
        accent="bg-amber-500"
      />
      <StatCard
        label="Coalesced"
        value={counts?.COALESCED ?? '–'}
        hint="joined in-flight calls"
        accent="bg-violet-500"
      />
      <StatCard
        label="Avg. miss cost"
        value={stats ? formatMs(stats.avgMissMs) : '–'}
        hint="what every hit saves"
        accent="bg-sky-500"
      />
      <StatCard
        label="Live entries"
        value={entryCount}
        hint={
          counts
            ? `${counts.EXPIRED} expired · ${counts.EVICT} evicted`
            : undefined
        }
        accent="bg-indigo-500"
      />
    </div>
  )
}
