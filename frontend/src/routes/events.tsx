import type {
  SourceName,
  CacheEvent,
  CacheEventType,
} from '#/features/sources/types'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { eventAppearance } from '#/features/events/eventAppearance'
import { useEventStream } from '#/features/events/EventStreamProvider'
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
  { value: 'books', label: 'Book catalogue' },
  { value: 'openlibrary', label: 'Open Library' },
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

  const visible = (frozen ?? events).filter(
    (event) =>
      (source === 'all' || event.source === source) && !hidden.has(event.type),
  )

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
                {['#', 'Time', 'Event', 'Source', 'Key', 'Duration'].map(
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
              {visible.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-muted-foreground"
                  >
                    No events match the filters
                  </td>
                </tr>
              )}
              {visible.map((event) => (
                <tr
                  key={event.id}
                  className="border-t border-line hover:bg-paper"
                >
                  <td className="px-4 py-2 text-xs tabular-nums text-muted-foreground">
                    {event.id}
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
      </Card>
    </div>
  )
}
