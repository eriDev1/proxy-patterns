import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { ChainDiagram } from '#/features/chain/ChainDiagram'
import { SourcePicker } from '#/features/sources/SourcePicker'
import { useSource } from '#/features/sources/hooks'
import type { SourceName } from '#/features/sources/types'
import { Card } from '#/ui/Card'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { PageHeader } from '#/ui/PageHeader'

export const Route = createFileRoute('/chain')({
  component: ProxyChainPage,
})

const COMPOSITION = [
  'const origin  = new MetricsProxy(realFetcher, originMetrics, clock)',
  'const limited = new RateLimitProxy({ inner: origin, bucket, ... })',
  'const cache   = new CacheProxy({ realFetcher: limited, store, ... })',
  'const edge    = new MetricsProxy(cache, edgeMetrics, clock)',
  '',
  'registerBookRoutes(app, { catalog: edge, editor })',
]

const REASONS = [
  [
    'Every layer implements IDataFetcher',
    'So each proxy wraps the next one without knowing what it is. The client gets the outermost layer and cannot tell how many proxies there are.',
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
  const [sourceName, setSourceName] = useState<SourceName>('openlibrary')
  const { source, error } = useSource(sourceName)

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Proxy Chain"
        description="Four proxies composed around one real subject. Counters update live as requests flow through."
        actions={<SourcePicker value={sourceName} onChange={setSourceName} />}
      />
      <ErrorMessage message={error?.message} />
      <div className="grid gap-4 lg:grid-cols-5">
        <Card
          className="lg:col-span-3"
          title="Layers"
          description="From the outside in"
        >
          {source ? (
            <ChainDiagram source={source} />
          ) : (
            <p className="text-sm text-muted-foreground">Loading…</p>
          )}
        </Card>
        <div className="space-y-4 lg:col-span-2">
          <Card
            title="Composition"
            description="backend/src/sources/createSource.ts"
          >
            <pre className="overflow-x-auto rounded-md bg-paper p-3 font-mono text-xs leading-relaxed text-foreground">
              {COMPOSITION.join('\n')}
            </pre>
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
