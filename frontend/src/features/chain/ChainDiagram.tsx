import {
  ArrowDown,
  Database,
  Gauge,
  Monitor,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { formatMs } from '#/lib/format'
import type { SourceSummary } from '#/features/sources/types'
import { cn } from '#/ui/cn'

interface Layer {
  icon: LucideIcon
  title: string
  role: string
  metrics: Array<[string, string]>
  highlight?: boolean
}

function buildLayers(source: SourceSummary): Layer[] {
  const { counts } = source.stats
  const served = counts.HIT + counts.STALE + counts.COALESCED
  return [
    {
      icon: Monitor,
      title: 'Client',
      role: 'Route handler, sees only IDataFetcher',
      metrics: [['Requests sent', String(source.edge.calls)]],
    },
    {
      icon: Gauge,
      title: 'MetricsProxy · edge',
      role: 'Smart-reference proxy: times what the client experiences',
      metrics: [
        ['p50', formatMs(source.edge.p50Ms)],
        ['p95', formatMs(source.edge.p95Ms)],
        ['Failures', String(source.edge.failures)],
      ],
    },
    {
      icon: ShieldCheck,
      title: 'CacheProxy',
      role: `Caching proxy: TTL ${formatMs(source.settings.ttlMs)}, ${source.settings.evictionPolicy.toUpperCase()} eviction, coalescing`,
      metrics: [
        ['Served here', String(served)],
        ['Misses passed down', String(counts.MISS + counts.REFRESH)],
        ['Entries', `${source.entries} / ${source.settings.maxEntries}`],
      ],
      highlight: true,
    },
    {
      icon: ShieldAlert,
      title: 'RateLimitProxy',
      role: `Protection proxy: ${source.settings.requestsPerSecond} req/s, burst ${source.settings.burst}`,
      metrics: [
        ['Throttled', String(counts.THROTTLED)],
        ['Tokens', `${source.bucket.tokens} / ${source.bucket.capacity}`],
      ],
    },
    {
      icon: Gauge,
      title: 'MetricsProxy · origin',
      role: 'Same class as the edge layer, measuring the real cost',
      metrics: [
        ['Calls', String(source.origin.calls)],
        ['p95', formatMs(source.origin.p95Ms)],
      ],
    },
    {
      icon: Database,
      title: source.layers.at(-1) ?? 'RealSubject',
      role: `RealSubject: ${source.description}`,
      metrics: [
        [
          'Upstream calls saved',
          String(Math.max(0, source.edge.calls - source.origin.calls)),
        ],
      ],
    },
  ]
}

export function ChainDiagram({ source }: { source: SourceSummary }) {
  const layers = buildLayers(source)
  return (
    <ol className="space-y-0">
      {layers.map((layer, index) => {
        const Icon = layer.icon
        return (
          <li key={layer.title}>
            <div
              className={cn(
                'grid gap-4 rounded-lg border px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto]',
                layer.highlight
                  ? 'border-primary/40 bg-primary-subtle'
                  : 'border-line bg-card',
              )}
            >
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-md',
                    layer.highlight
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-paper text-muted-foreground',
                  )}
                >
                  <Icon size={16} />
                </span>
                <div className="min-w-0">
                  <div
                    className={cn(
                      'text-sm font-semibold',
                      layer.highlight ? 'text-primary' : 'text-foreground',
                    )}
                  >
                    {layer.title}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {layer.role}
                  </div>
                </div>
              </div>
              <dl className="flex flex-wrap gap-x-6 gap-y-1 md:justify-end">
                {layer.metrics.map(([label, value]) => (
                  <div key={label} className="text-right">
                    <dt className="text-[11px] text-muted-foreground">
                      {label}
                    </dt>
                    <dd className="text-sm font-semibold tabular-nums text-foreground">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            {index < layers.length - 1 && (
              <div className="flex justify-center py-1 text-line-secondary">
                <ArrowDown size={16} />
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
