import { createFileRoute } from '@tanstack/react-router'
import { Gauge } from 'lucide-react'
import { EntriesList } from '#/features/cache/components/EntriesList'
import { EventFeed } from '#/features/cache/components/EventFeed'
import { LatencyChart } from '#/features/cache/components/LatencyChart'
import { ProxyFlow } from '#/features/cache/components/ProxyFlow'
import { QueryPlayground } from '#/features/cache/components/QueryPlayground'
import { SettingsPanel } from '#/features/cache/components/SettingsPanel'
import { StatsGrid } from '#/features/cache/components/StatsGrid'
import {
  useCacheEntries,
  useCacheEvents,
  useCacheOverview,
} from '#/features/cache/hooks'
import { primaryOutcome, usePlayground } from '#/features/cache/usePlayground'
import { Button } from '#/ui/Button'
import { Card } from '#/ui/Card'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { PageHeader } from '#/ui/PageHeader'

export const Route = createFileRoute('/')({
  component: CacheLabPage,
})

function CacheLabPage() {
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

      <div className="space-y-4">
        <ErrorMessage message={overview.error?.message} />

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
