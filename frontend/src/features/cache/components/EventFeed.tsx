import { formatMs, formatRelative } from '#/lib/format'
import { useNow } from '#/lib/useNow'
import { eventAppearance } from '#/features/events/eventAppearance'
import type { CacheEvent } from '#/features/sources/types'
import { Badge } from '#/ui/Badge'

export function EventFeed({
  events,
  showSource = false,
}: {
  events: CacheEvent[]
  showSource?: boolean
}) {
  const now = useNow(1000)

  if (events.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        No cache activity yet
      </p>
    )
  }

  return (
    <ol className="-mx-5 max-h-80 overflow-y-auto">
      {events.map((event) => {
        const appearance = eventAppearance[event.type]
        return (
          <li
            key={event.id}
            className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 border-t border-line px-5 py-2 first:border-t-0"
          >
            <Badge tone={appearance.tone} className="justify-center">
              {appearance.label}
            </Badge>
            <span
              className="truncate font-mono text-xs text-foreground"
              title={event.key}
            >
              {showSource
                ? event.key
                : event.key.slice(event.source.length + 1) || '(no filters)'}
            </span>
            <span className="text-right text-xs tabular-nums text-muted-foreground">
              {event.durationMs !== undefined && (
                <span className="mr-2 text-foreground">
                  {formatMs(event.durationMs)}
                </span>
              )}
              {formatRelative(event.at, now)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
