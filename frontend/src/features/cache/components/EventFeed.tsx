import { Badge } from '#/ui/Badge'
import { formatMs, formatRelative } from '#/lib/format'
import { useNow } from '#/lib/useNow'
import type { CacheEvent } from '#/features/cache/types'
import { eventAppearance } from '#/features/cache/eventAppearance'

interface EventFeedProps {
  events: CacheEvent[]
}

export function EventFeed({ events }: EventFeedProps) {
  const now = useNow(1000)

  if (events.length === 0) {
    return (
      <p className="py-10 text-center text-xs text-zinc-400">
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
            className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 border-t border-zinc-100 px-5 py-2 first:border-t-0"
          >
            <Badge tone={appearance.tone} className="justify-center">
              {appearance.label}
            </Badge>
            <span
              className="truncate font-mono text-xs text-zinc-600"
              title={event.key}
            >
              {event.key}
            </span>
            <span className="text-right text-[11px] tabular-nums text-zinc-400">
              {event.durationMs !== undefined && (
                <span className="mr-2 text-zinc-500">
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
