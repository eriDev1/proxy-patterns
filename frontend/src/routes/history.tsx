import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { historyApi, historyKeys } from '#/features/history/api'
import { bucketMetrics, summarize } from '#/features/history/bucketMetrics'
import { SourcePicker } from '#/features/sources/SourcePicker'
import type { SourceName } from '#/features/sources/types'
import { formatMs, formatPercent } from '#/lib/format'
import { useNow } from '#/lib/useNow'
import { Badge } from '#/ui/Badge'
import { Card } from '#/ui/Card'
import { ColumnChart } from '#/ui/charts'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { PageHeader } from '#/ui/PageHeader'
import { SegmentedControl } from '#/ui/SegmentedControl'
import { StatCard } from '#/ui/StatCard'

export const Route = createFileRoute('/history')({
  component: HistoryPage,
})

type Range = '60' | '1440'

const RANGES = [
  { value: '60', label: 'Last hour' },
  { value: '1440', label: 'Last 24 hours' },
] as const

const REFRESH_MS = 15_000

function formatDate(value: string): string {
  return new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function HistoryPage() {
  const [source, setSource] = useState<SourceName>('openlibrary')
  const [range, setRange] = useState<Range>('60')
  const minutes = Number(range)
  const now = useNow(REFRESH_MS)

  const metrics = useQuery({
    queryKey: historyKeys.metrics(source, minutes),
    queryFn: () => historyApi.metrics(source, minutes),
    refetchInterval: REFRESH_MS,
  })
  const keys = useQuery({
    queryKey: historyKeys.keys(source),
    queryFn: () => historyApi.keys(source),
    refetchInterval: REFRESH_MS,
  })
  const benchmarks = useQuery({
    queryKey: historyKeys.benchmarks,
    queryFn: historyApi.benchmarks,
  })
  const settings = useQuery({
    queryKey: historyKeys.settings,
    queryFn: historyApi.settings,
  })

  const rows = metrics.data ?? []
  const summary = summarize(rows)
  const buckets = bucketMetrics(rows, minutes, minutes === 60 ? 1 : 60, now)

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="History"
        description="Saved in Supabase by the proxy's observers, so it survives server restarts."
        actions={<SourcePicker value={source} onChange={setSource} />}
      />

      <div className="space-y-4">
        <ErrorMessage message={metrics.error?.message} />

        <div className="flex items-center justify-between">
          <SegmentedControl<Range>
            value={range}
            options={RANGES}
            onChange={setRange}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Requests"
            value={summary.requests.toLocaleString()}
            dotClassName="bg-primary"
          />
          <StatCard
            label="Hit ratio"
            value={formatPercent(summary.hitRatio)}
            hint="hits + stale + coalesced"
            dotClassName="bg-hit"
          />
          <StatCard
            label="Misses"
            value={summary.misses.toLocaleString()}
            hint="calls that reached the origin"
            dotClassName="bg-miss"
          />
          <StatCard
            label="Avg. miss time"
            value={formatMs(summary.avgMissMs)}
            dotClassName="bg-stale"
          />
        </div>

        <Card
          title="Requests over time"
          description={minutes === 60 ? 'Per minute' : 'Per hour'}
        >
          <ColumnChart
            data={buckets.map((bucket) => ({
              label: bucket.label,
              segments: [
                { value: bucket.served, className: 'bg-hit' },
                { value: bucket.misses, className: 'bg-miss' },
              ],
            }))}
            emptyLabel="No requests in this period"
          />
          <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-sm bg-hit" />
              Served by the cache
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-sm bg-miss" />
              Sent to the origin
            </span>
          </div>
        </Card>

        <Card
          title="Most requested keys"
          description="From the cache_key_stats view"
          bodyClassName="p-0 pt-4"
        >
          <HistoryTable
            headings={[
              'Key',
              'Requests',
              'From cache',
              'Misses',
              'Avg. miss time',
              'Last seen',
            ]}
            rows={(keys.data ?? []).map((row) => [
              <span key="key" className="font-mono text-xs">
                {row.cacheKey.slice(row.source.length + 1) || '(no filters)'}
              </span>,
              row.requests,
              formatPercent(
                row.requests === 0 ? 0 : row.servedFromCache / row.requests,
              ),
              row.misses,
              row.avgMissMs === null ? '–' : formatMs(row.avgMissMs),
              formatDate(row.lastSeen),
            ])}
          />
        </Card>

        <div className="grid gap-4 2xl:grid-cols-2">
          <Card
            title="Benchmark runs"
            description="Every run is saved"
            bodyClassName="p-0 pt-4"
          >
            <HistoryTable
              headings={[
                'When',
                'Mode',
                'Requests',
                'Duration',
                'p50',
                'Origin calls',
              ]}
              rows={(benchmarks.data ?? []).map((run) => [
                formatDate(run.createdAt),
                <Badge
                  key="mode"
                  tone={run.mode === 'proxy' ? 'primary' : 'amber'}
                >
                  {run.mode}
                </Badge>,
                run.requests,
                formatMs(run.durationMs),
                formatMs(run.p50Ms),
                run.originCalls,
              ])}
            />
          </Card>
          <Card
            title="Settings changes"
            description="Audit trail from the Settings page"
            bodyClassName="p-0 pt-4"
          >
            <HistoryTable
              headings={['When', 'Source', 'Field', 'Change']}
              rows={(settings.data ?? []).map((change) => [
                formatDate(change.changedAt),
                change.source,
                change.field,
                <span key="change" className="font-mono text-xs">
                  {change.oldValue} → {change.newValue}
                </span>,
              ])}
            />
          </Card>
        </div>
      </div>
    </div>
  )
}

function HistoryTable({
  headings,
  rows,
}: {
  headings: string[]
  rows: React.ReactNode[][]
}) {
  return (
    <div className="max-h-96 overflow-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-paper">
          <tr className="text-left">
            {headings.map((heading) => (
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
          {rows.length === 0 && (
            <tr>
              <td
                colSpan={headings.length}
                className="py-8 text-center text-muted-foreground"
              >
                Nothing recorded yet
              </td>
            </tr>
          )}
          {rows.map((cells, index) => (
            <tr
              key={index}
              className="border-t border-line whitespace-nowrap hover:bg-paper"
            >
              {cells.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-4 py-2.5 tabular-nums">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
