import type {
  SourceName,
  CacheEvent,
  CacheEventType,
} from '#/features/sources/types'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { History, Pause, Play } from 'lucide-react'
import { eventAppearance } from '#/features/events/eventAppearance'
import { useEventStream } from '#/features/events/EventStreamProvider'
import { sourcesApi } from '#/features/sources/api'
import { formatMs } from '#/lib/format'
import { Badge } from '#/ui/Badge'
import { Button } from '#/ui/Button'
import { Card } from '#/ui/Card'
import { PageHeader } from '#/ui/PageHeader'
import { SegmentedControl } from '#/ui/SegmentedControl'
import { cn } from '#/ui/cn'

export const Route = createFileRoute('/events')({
  component: EventsPage,
})

type SourceFilter = 'all' | SourceName

const SOURCE_OPTIONS = [
  { value: 'all', label: 'All sources' },
  { value: 'library', label: 'Library' },
  { value: 'openlibrary', label: 'Search' },
  { value: 'works', label: 'Book details' },
] as const

const TYPES = Object.keys(eventAppearance) as CacheEventType[]

function formatTime(timestamp: number): string {
  const date = new Date(timestamp)
  return `${date.toLocaleTimeString([], { hour12: false })}.${String(date.getMilliseconds()).padStart(3, '0')}`
}

function EventsPage() {
  const { events, connected } = useEventStream()
  const [source, setSource] = useState<SourceFilter>('all')
  const [hidden, setHidden] = useState<Set<CacheEventType>>(new Set())
  const [frozen, setFrozen] = useState<CacheEvent[] | null>(null)
  const [before, setBefore] = useState<number>()
  const live = frozen ?? events

  const older = useInfiniteQuery({
    queryKey: ['events', 'older', source, before],
    queryFn: ({ pageParam }) =>
      sourcesApi.eventPage({
        cursor: pageParam,
        before: pageParam ? undefined : before,
        source: source === 'all' ? undefined : source,
      }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled: before !== undefined,
  })

  const matches = (event: CacheEvent) =>
    (source === 'all' || event.source === source) && !hidden.has(event.type)
  const rows = [
    ...live.filter(matches).map((event) => ({ ...event, origin: 'live' })),
    ...(older.data?.pages ?? [])
      .flatMap((page) => page.items)
      .filter(matches)
      .map((event) => ({ ...event, origin: 'saved' })),
  ]
  const canLoadMore = before === undefined || older.hasNextPage

  const loadOlder = () => {
    if (before === undefined) setBefore(live.at(-1)?.at ?? Date.now())
    else void older.fetchNextPage()
  }

  const toggleType = (type: CacheEventType) =>
    setHidden((current) => {
      const next = new Set(current)
      if (next.has(type)) next.delete(type)
      else next.add(type)
      return next
    })

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Event stream"
        description={`Every decision the proxies make, pushed over Server-Sent Events by an observer. ${connected ? 'Connected.' : 'Reconnecting…'}`}
        actions={
          <Button
            variant="secondary"
            onClick={() => setFrozen(frozen ? null : events)}
          >
            {frozen ? <Play size={14} /> : <Pause size={14} />}
            {frozen ? 'Resume' : 'Pause'}
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SegmentedControl<SourceFilter>
          value={source}
          options={SOURCE_OPTIONS}
          onChange={setSource}
        />
        <div className="flex flex-wrap gap-1.5">
          {TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => toggleType(type)}
              className={cn(
                'rounded-sm transition-opacity',
                hidden.has(type) && 'opacity-35',
              )}
            >
              <Badge tone={eventAppearance[type].tone}>
                {eventAppearance[type].label}
              </Badge>
            </button>
          ))}
        </div>
      </div>

      <Card bodyClassName="p-0">
        <div className="max-h-[70vh] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-paper">
              <tr className="text-left">
                {['', 'Time', 'Event', 'Source', 'Key', 'Duration'].map(
                  (heading) => (
                    <th
                      key={heading}
                      className="h-10 px-4 text-[13px] font-medium text-muted-foreground"
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-muted-foreground"
                  >
                    No events match the filters
                  </td>
                </tr>
              )}
              {rows.map((event) => (
                <tr
                  key={`${event.origin}-${event.id}`}
                  className="border-t border-line hover:bg-paper"
                >
                  <td className="px-4 py-2 text-[11px] text-muted-foreground">
                    {event.origin}
                  </td>
                  <td className="px-4 py-2 font-mono text-xs tabular-nums text-muted-foreground">
                    {formatTime(event.at)}
                  </td>
                  <td className="px-4 py-2">
                    <Badge tone={eventAppearance[event.type].tone}>
                      {eventAppearance[event.type].label}
                    </Badge>
                  </td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">
                    {event.source}
                  </td>
                  <td
                    className="max-w-md truncate px-4 py-2 font-mono text-xs text-foreground"
                    title={event.key}
                  >
                    {event.key}
                  </td>
                  <td className="px-4 py-2 text-xs tabular-nums text-foreground">
                    {event.durationMs === undefined
                      ? ''
                      : formatMs(event.durationMs)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-xs text-muted-foreground">
          <span>
            {live.length} live
            {older.data
              ? ` · ${older.data.pages.reduce((total, page) => total + page.items.length, 0)} loaded from Supabase`
              : ''}
          </span>
          <Button
            size="sm"
            variant="secondary"
            disabled={!canLoadMore || older.isFetching}
            onClick={loadOlder}
          >
            <History size={13} />
            {older.isFetching
              ? 'Loading…'
              : canLoadMore
                ? 'Load older'
                : 'No older events'}
          </Button>
        </div>
      </Card>
    </div>
  )
}
