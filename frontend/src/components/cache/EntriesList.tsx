import { Badge } from '#/components/ui/Badge'
import { formatSeconds } from '#/lib/format'
import { useNow } from '#/lib/useNow'
import type { CacheEntry } from '#/lib/types'

interface EntriesListProps {
  entries: CacheEntry[]
  ttlMs: number
  fetchedAt: number
}

export function EntriesList({ entries, ttlMs, fetchedAt }: EntriesListProps) {
  const now = useNow(250)
  const elapsedSinceFetch = now - fetchedAt
  const live = entries
    .map((entry) => ({
      ...entry,
      remainingMs: entry.ttlRemainingMs - elapsedSinceFetch,
    }))
    .filter((entry) => entry.remainingMs > 0)

  if (live.length === 0) {
    return (
      <p className="py-10 text-center text-xs text-zinc-400">
        The cache is empty
      </p>
    )
  }

  return (
    <ul className="-mx-5 max-h-80 overflow-y-auto">
      {live.map((entry) => {
        const lifetime = Math.max(entry.expiresAt - entry.storedAt, ttlMs, 1)
        const progress = Math.min(1, entry.remainingMs / lifetime)
        return (
          <li
            key={entry.key}
            className="border-t border-zinc-100 px-5 py-2.5 first:border-t-0"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Badge>{entry.source}</Badge>
                <span
                  className="truncate font-mono text-xs text-zinc-600"
                  title={entry.key}
                >
                  {entry.key.slice(entry.source.length + 1) || '(no filters)'}
                </span>
              </div>
              <span className="text-[11px] tabular-nums text-zinc-400">
                {formatSeconds(entry.remainingMs)} left
              </span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-zinc-100">
              <div
                className={`h-full rounded-full transition-[width] duration-200 ease-linear ${progress < 0.2 ? 'bg-amber-400' : 'bg-zinc-900'}`}
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
