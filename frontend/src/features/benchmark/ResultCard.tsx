import { formatMs } from '#/lib/format'
import { Badge } from '#/ui/Badge'
import { Card } from '#/ui/Card'
import type { BenchmarkResult } from './types'

interface ResultCardProps {
  title: string
  description: string
  result?: BenchmarkResult
  running: boolean
}

export function ResultCard({
  title,
  description,
  result,
  running,
}: ResultCardProps) {
  const rows: Array<[string, string]> = result
    ? [
        ['Total time', formatMs(result.durationMs)],
        ['Throughput', `${result.throughputRps.toFixed(1)} req/s`],
        [
          'p50 / p95 / p99',
          `${formatMs(result.latency.p50Ms)} / ${formatMs(result.latency.p95Ms)} / ${formatMs(result.latency.p99Ms)}`,
        ],
        ['Origin calls', `${result.originCalls} of ${result.requests}`],
        [
          'Failed',
          `${result.failed}${result.throttled ? ` (${result.throttled} throttled)` : ''}`,
        ],
      ]
    : []

  return (
    <Card
      title={title}
      description={description}
      action={
        running ? (
          <Badge tone="amber">Running…</Badge>
        ) : (
          result && <Badge tone="green">Done</Badge>
        )
      }
    >
      {result ? (
        <div className="space-y-4">
          <dl className="divide-y divide-line">
            {rows.map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between py-2 text-sm"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium tabular-nums text-foreground">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          {result.mode === 'proxy' && (
            <div className="flex flex-wrap gap-2">
              <Badge tone="green">{result.cache.hits} hits</Badge>
              <Badge tone="violet">{result.cache.coalesced} coalesced</Badge>
              <Badge tone="amber">{result.cache.misses} misses</Badge>
            </div>
          )}
        </div>
      ) : (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {running ? 'Sending requests…' : 'Not run yet'}
        </p>
      )}
    </Card>
  )
}
