import { formatSeconds } from '#/lib/format'
import { useNow } from '#/lib/useNow'
import type { CacheEntry } from '#/features/sources/types'
import { Badge } from '#/ui/Badge'
import { cn } from '#/ui/cn'

interface EntriesListProps {
  entries: CacheEntry[]
  fetchedAt: number
}

export function EntriesList({ entries, fetchedAt }: EntriesListProps) {
  const now = useNow(250)
  const elapsed = now - fetchedAt
  const live = entries
    .map((entry) => ({
      ...entry,
      freshMs: entry.ttlRemainingMs - elapsed,
      staleMs:
        entry.staleUntil - entry.expiresAt + entry.ttlRemainingMs - elapsed,
    }))
    .filter((entry) => entry.staleMs > 0)
    .sort((a, b) => b.storedAt - a.storedAt)

  if (live.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        The cache is empty
      </p>
    )
  }

  return (
    <ul className="-mx-5 max-h-80 overflow-y-auto">
      {live.map((entry) => {
        const fresh = entry.freshMs > 0
        const lifetime = Math.max(entry.expiresAt - entry.storedAt, 1)
        const progress = fresh ? Math.min(1, entry.freshMs / lifetime) : 1
        return (
          <li
            key={entry.key}
            className="border-t border-line px-5 py-2.5 first:border-t-0"
          >
            <div className="flex items-center justify-between gap-3">
              <span
                className="truncate font-mono text-xs text-foreground"
                title={entry.key}
              >
                {entry.key.split(':').slice(1).join(':') || '(no filters)'}
              </span>
              <span className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-muted-foreground">
                {fresh ? (
                  `${formatSeconds(entry.freshMs)} left`
                ) : (
                  <Badge tone="sky">stale {formatSeconds(entry.staleMs)}</Badge>
                )}
              </span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-paper">
              <div
                className={cn(
                  'h-full rounded-full transition-[width] duration-200 ease-linear',
                  fresh
                    ? progress < 0.2
                      ? 'bg-miss'
                      : 'bg-primary'
                    : 'bg-stale',
                )}
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
