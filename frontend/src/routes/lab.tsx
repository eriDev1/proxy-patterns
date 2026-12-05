import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { EntriesList } from '#/features/cache/components/EntriesList'
import { EventFeed } from '#/features/cache/components/EventFeed'
import { LatencyChart } from '#/features/cache/components/LatencyChart'
import { ProxyFlow } from '#/features/cache/components/ProxyFlow'
import { QueryPlayground } from '#/features/cache/components/QueryPlayground'
import { StatsGrid } from '#/features/cache/components/StatsGrid'
import { usePlayground } from '#/features/cache/usePlayground'
import { useEventStream } from '#/features/events/EventStreamProvider'
import { SourcePicker } from '#/features/sources/SourcePicker'
import { useSource, useSourceEntries } from '#/features/sources/hooks'
import { primaryOutcome } from '#/features/sources/measureRequest'
import type { SourceName } from '#/features/sources/types'
import { Button } from '#/ui/Button'
import { Card } from '#/ui/Card'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { PageHeader } from '#/ui/PageHeader'

export const Route = createFileRoute('/lab')({
  component: CacheLabPage,
})

const PLACEHOLDERS: Record<SourceName, string> = {
  books: 'Search the catalogue, e.g. tolkien',
  openlibrary: 'Search openlibrary.org, e.g. dune',
}

function CacheLabPage() {
  const [sourceName, setSourceName] = useState<SourceName>('books')
  const { source, error } = useSource(sourceName)
  const entries = useSourceEntries(sourceName)
  const playground = usePlayground(sourceName)
  const { events } = useEventStream()
  const sourceEvents = events
    .filter((event) => event.source === sourceName)
    .slice(0, 100)

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Cache Lab"
        description="A CacheProxy in front of a deliberately slow real fetcher. Same interface, very different speed."
        actions={<SourcePicker value={sourceName} onChange={setSourceName} />}
      />

      <div className="space-y-4">
        <ErrorMessage message={error?.message} />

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
            source={source}
          />
        </Card>

        <StatsGrid source={source} />

        <div className="grid gap-4 lg:grid-cols-5">
          <Card
            className="lg:col-span-3"
            title="Playground"
            description={`GET through the ${source?.label ?? 'source'} proxy chain, timed in the browser`}
          >
            <QueryPlayground
              placeholder={PLACEHOLDERS[sourceName]}
              latest={playground.latest}
              isRunning={playground.isRunning}
              error={playground.error}
              onRun={playground.run}
            />
          </Card>
          <Card
            className="lg:col-span-2"
            title="Response times"
            description="One bar per round trip"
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
            <LatencyChart
              runs={playground.runs}
              referenceMs={
                source?.settings.latencyMs ?? source?.stats.avgMissMs ?? 0
              }
            />
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card
            title="Event log"
            description="Streamed live from the proxy's observers"
          >
            <EventFeed events={sourceEvents} />
          </Card>
          <Card
            title="Cached entries"
            description="Each key and how much of its TTL is left"
          >
            <EntriesList
              entries={entries.data ?? []}
              fetchedAt={entries.dataUpdatedAt}
            />
          </Card>
        </div>
      </div>
    </div>
  )
}
