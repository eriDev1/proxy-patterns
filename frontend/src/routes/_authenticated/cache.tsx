import { createFileRoute } from '@tanstack/react-router'
import { Gauge } from 'lucide-react'
import { Card } from '#/components/ui/Card'
import { Button } from '#/components/ui/Button'
import { ErrorMessage } from '#/components/ui/ErrorMessage'
import { PageHeader } from '#/components/ui/PageHeader'
import { EntriesList } from '#/components/cache/EntriesList'
import { EventFeed } from '#/components/cache/EventFeed'
import { LatencyChart } from '#/components/cache/LatencyChart'
import { ProxyFlow } from '#/components/cache/ProxyFlow'
import { QueryPlayground } from '#/components/cache/QueryPlayground'
import { SettingsPanel } from '#/components/cache/SettingsPanel'
import { StatsGrid } from '#/components/cache/StatsGrid'
import {
  useCacheEntries,
  useCacheEvents,
  useCacheOverview,
} from '#/lib/useCacheData'
import { primaryOutcome, usePlayground } from '#/lib/usePlayground'
import { useSessionQuery } from '#/lib/sessionQuery'

export const Route = createFileRoute('/_authenticated/cache')({
  component: CacheLabPage,
})

function CacheLabPage() {
  const { role } = useSessionQuery()
  const overview = useCacheOverview()
  const events = useCacheEvents()
  const entries = useCacheEntries()
  const playground = usePlayground()

  const settings = overview.data?.settings
  const latencyMs = settings?.latencyMs ?? 0

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <PageHeader
        icon={Gauge}
        title="Cache Lab"
        description="A CacheProxy in front of a deliberately slow DataFetcher. Same interface, very different speed."
      />

      <ErrorMessage message={overview.error?.message} />

      <div className="space-y-4">
        <Card
          title="Request path"
          description="What happened to the most recent request"
        >
          <ProxyFlow
            outcome={
              playground.latest
                ? primaryOutcome(playground.latest.outcomes)
                : undefined
            }
            latencyMs={latencyMs}
          />
        </Card>

        <StatsGrid
          stats={overview.data?.stats}
          entryCount={entries.data?.length ?? 0}
        />

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Card
              title="Playground"
              description="Send GET /books through the proxy and time it in the browser"
            >
              <QueryPlayground
                latest={playground.latest}
                isRunning={playground.isRunning}
                error={playground.error}
                onRun={playground.run}
              />
            </Card>
            <Card
              title="Response times"
              description="Every bar is one round trip as the browser measured it"
              action={
                playground.runs.length > 0 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={playground.clearRuns}
                  >
                    Clear
                  </Button>
                )
              }
            >
              <LatencyChart runs={playground.runs} latencyMs={latencyMs} />
            </Card>
          </div>

          <Card
            title="Configuration"
            description="Applied at runtime, with no restart"
          >
            {settings && (
              <SettingsPanel
                key={`${settings.ttlMs}-${settings.latencyMs}-${settings.maxEntries}`}
                settings={settings}
                sources={overview.data?.sources ?? []}
                editable={role === 'staff'}
              />
            )}
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card
            title="Event log"
            description="Emitted by the proxy to its observers"
          >
            <EventFeed events={events.data ?? []} />
          </Card>
          <Card
            title="Cached entries"
            description="Each key and how much of its TTL is left"
          >
            <EntriesList
              entries={entries.data ?? []}
              ttlMs={settings?.ttlMs ?? 1}
              fetchedAt={entries.dataUpdatedAt}
            />
          </Card>
        </div>
      </div>
    </div>
  )
}
