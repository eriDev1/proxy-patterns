import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowUpRight } from 'lucide-react'
import { EventFeed } from '#/features/cache/components/EventFeed'
import { useEventStream } from '#/features/events/EventStreamProvider'
import { useEventsPerSecond } from '#/features/events/useEventsPerSecond'
import { useSources } from '#/features/sources/hooks'
import type { SourceSummary } from '#/features/sources/types'
import { formatMs, formatPercent } from '#/lib/format'
import { Badge } from '#/ui/Badge'
import { Card } from '#/ui/Card'
import { ColumnChart } from '#/ui/charts'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { PageHeader } from '#/ui/PageHeader'
import { StatCard } from '#/ui/StatCard'

export const Route = createFileRoute('/')({
  component: DashboardPage,
})

function totals(sources: SourceSummary[]) {
  const sum = (pick: (source: SourceSummary) => number) =>
    sources.reduce((total, source) => total + pick(source), 0)
  const requests = sum((source) => source.stats.requests)
  const served = sum(
    (source) =>
      source.stats.counts.HIT +
      source.stats.counts.STALE +
      source.stats.counts.COALESCED,
  )
  return {
    requests,
    hitRatio: requests === 0 ? 0 : served / requests,
    saved: sum((source) =>
      Math.max(0, source.edge.calls - source.origin.calls),
    ),
    edgeAvg:
      requests === 0
        ? 0
        : sum((source) => source.edge.avgMs * source.edge.count) /
          Math.max(
            1,
            sum((source) => source.edge.count),
          ),
    originAvg:
      sum((source) => source.origin.avgMs * source.origin.count) /
      Math.max(
        1,
        sum((source) => source.origin.count),
      ),
    throttled: sum((source) => source.stats.counts.THROTTLED),
  }
}

function DashboardPage() {
  const sources = useSources()
  const { events } = useEventStream()
  const perSecond = useEventsPerSecond(events)
  const list = sources.data ?? []
  const summary = sources.data ? totals(list) : undefined
  const show = (
    value: (current: ReturnType<typeof totals>) => string | number,
  ) => (summary ? value(summary) : '–')

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Dashboard"
        description="Every request in this app flows through a chain of proxies. These are their live numbers."
      />

      <div className="space-y-4">
        <ErrorMessage message={sources.error?.message} />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard
            label="Requests"
            value={show((current) => current.requests.toLocaleString())}
            hint="through every proxy chain"
            dotClassName="bg-primary"
          />
          <StatCard
            label="Hit ratio"
            value={show((current) => formatPercent(current.hitRatio))}
            hint="hits + stale + coalesced"
            dotClassName="bg-hit"
          />
          <StatCard
            label="Upstream calls saved"
            value={show((current) => current.saved.toLocaleString())}
            hint="edge calls − origin calls"
            dotClassName="bg-coalesced"
          />
          <StatCard
            label="Avg response"
            value={show((current) => formatMs(current.edgeAvg))}
            hint={
              summary ? `origin avg ${formatMs(summary.originAvg)}` : undefined
            }
            dotClassName="bg-stale"
          />
          <StatCard
            label="Throttled"
            value={show((current) => current.throttled)}
            hint="rejected by RateLimitProxy"
            dotClassName="bg-danger"
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card
            className="lg:col-span-2"
            title="Live traffic"
            description="Requests per second over the last minute, from the event stream"
          >
            <ColumnChart
              data={perSecond.map((bucket) => ({
                label: bucket.label,
                segments: [
                  { value: bucket.served, className: 'bg-hit' },
                  { value: bucket.missed, className: 'bg-miss' },
                ],
              }))}
              emptyLabel="Waiting for traffic. Try the Cache Lab or the Benchmark."
            />
            <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-sm bg-hit" />
                Served by the proxy
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-sm bg-miss" />
                Sent to the origin
              </span>
            </div>
          </Card>
          <Card
            title="Recent events"
            description="Latest decisions across all sources"
            bodyClassName="px-5 pt-3 pb-2"
          >
            <EventFeed events={events.slice(0, 8)} showSource />
          </Card>
        </div>

        <Card
          title="Sources"
          description="One proxy chain per data source"
          bodyClassName="p-0 pt-4"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-paper">
                <tr className="text-left">
                  {[
                    'Source',
                    'Eviction',
                    'TTL',
                    'Entries',
                    'Hit ratio',
                    'Edge p50 / p95',
                    'Origin p95',
                    'Saved',
                    'Tokens',
                    '',
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="h-10 px-4 text-[13px] font-medium whitespace-nowrap text-muted-foreground"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((source) => (
                  <tr
                    key={source.name}
                    className="border-t border-line whitespace-nowrap hover:bg-paper"
                  >
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-foreground">
                        {source.label}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {source.description}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone="primary">
                        {source.settings.evictionPolicy.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">
                      {formatMs(source.settings.ttlMs)}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">
                      {source.entries} / {source.settings.maxEntries}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">
                      {formatPercent(source.stats.hitRatio)}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">
                      {formatMs(source.edge.p50Ms)} /{' '}
                      {formatMs(source.edge.p95Ms)}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">
                      {formatMs(source.origin.p95Ms)}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">
                      {Math.max(0, source.edge.calls - source.origin.calls)}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">
                      {source.bucket.tokens} / {source.bucket.capacity}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Link
                        to="/settings"
                        className="inline-flex items-center gap-1 text-[13px] text-primary hover:underline"
                      >
                        Configure <ArrowUpRight className="size-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}
