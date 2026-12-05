import {
  createFileRoute,
  stripSearchParams,
  useNavigate,
} from '@tanstack/react-router'
import type { SearchSchemaInput } from '@tanstack/react-router'
import { pick } from '#/lib/search'
import { useCallback } from 'react'
import { ArrowDown, RotateCcw, Trash2 } from 'lucide-react'
import { LayerCard } from '#/features/chain/LayerCard'
import { builderCode } from '#/features/chain/builderCode'
import { SourcePicker } from '#/features/sources/SourcePicker'
import {
  useSource,
  useSourceActions,
  useWarmer,
} from '#/features/sources/hooks'
import { SOURCE_NAMES } from '#/features/sources/types'
import type { SourceName } from '#/features/sources/types'
import { Button } from '#/ui/Button'
import { formatMs } from '#/lib/format'
import { Card } from '#/ui/Card'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { PageHeader } from '#/ui/PageHeader'

export const Route = createFileRoute('/chain')({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput) => ({
    source: pick(search.source, SOURCE_NAMES, 'library'),
  }),
  search: {
    middlewares: [stripSearchParams({ source: 'library' })],
  },
  component: ProxyChainPage,
})

const REASONS = [
  [
    'Every layer extends FetcherProxy',
    'Each proxy wraps the next one through the DataFetcher interface without knowing what it is. This page renders them all with the same describe() and configure(), so no layer is special-cased.',
  ],
  [
    'Access control sits outermost',
    'The library chain starts with an AccessProxy. A request without an owner is refused before it can read or fill anyone’s cache, and the owner is part of the cache key, so every user gets private entries.',
  ],
  [
    'Rate limiting sits behind the cache',
    'Only misses spend tokens. A hit never touches the protected upstream, so the cache itself protects the origin.',
  ],
  [
    'The same MetricsProxy is used twice',
    'At the edge it measures what users feel; at the origin it measures the real cost. Their difference is the work the cache saved.',
  ],
]

function ProxyChainPage() {
  const { source: sourceName } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const setSourceName = (source: SourceName) =>
    void navigate({ search: { source } })
  const { source, error } = useSource(sourceName)
  const { configure, clearCache, resetStats } = useSourceActions(sourceName)
  const warmer = useWarmer().data
  const onConfigure = useCallback(
    (layer: number) => (patch: Record<string, number | string>) =>
      configure.mutate({ layer, patch }),
    [configure.mutate],
  )

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Proxy Chain"
        description="Every layer a request passes through. Change a setting and it applies immediately."
        actions={<SourcePicker value={sourceName} onChange={setSourceName} />}
      />
      <div className="mb-4 space-y-2 empty:hidden">
        <ErrorMessage message={error?.message ?? configure.error?.message} />
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <Card
          className="lg:col-span-3"
          title="Layers"
          description="From the outside in"
          action={
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => clearCache.mutate()}
              >
                <Trash2 size={13} /> Clear cache
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => resetStats.mutate()}
              >
                <RotateCcw size={13} /> Reset stats
              </Button>
            </div>
          }
        >
          {source ? (
            <ol>
              {source.layers.map((layer, index) => (
                <li key={`${layer.kind}-${layer.label}`}>
                  <LayerCard layer={layer} onConfigure={onConfigure(index)} />
                  <div className="flex justify-center py-1 text-line-secondary">
                    <ArrowDown size={16} />
                  </div>
                </li>
              ))}
              <li>
                <LayerCard
                  layer={{
                    kind: source.origin,
                    label: 'real subject',
                    stats: { saved: source.saved },
                    settings: [],
                  }}
                  role={source.description}
                />
              </li>
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">Loading…</p>
          )}
        </Card>
        <div className="space-y-4 lg:col-span-2">
          <Card
            title="Composition"
            description="backend/src/main.ts, built with the ProxyChain builder"
          >
            <pre className="overflow-x-auto rounded-md bg-paper p-3 font-mono text-xs leading-relaxed text-foreground">
              {source ? builderCode(source) : ''}
            </pre>
          </Card>
          <Card
            title="Cache warmer"
            description="A background worker that refreshes popular entries before they expire"
          >
            {warmer ? (
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                {[
                  ['Runs every', formatMs(warmer.intervalMs)],
                  ['Refreshes', `${formatMs(warmer.aheadMs)} before expiry`],
                  ['Only if used', `at least ${warmer.minHits}× since stored`],
                  ['Prefetched', warmer.prefetched.toLocaleString()],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-medium text-foreground tabular-nums">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">Loading…</p>
            )}
          </Card>
          <Card title="Why this order" bodyClassName="px-5 pb-5 pt-3">
            <ul className="space-y-3">
              {REASONS.map(([title, body]) => (
                <li key={title}>
                  <div className="text-sm font-medium text-foreground">
                    {title}
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">{body}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}
