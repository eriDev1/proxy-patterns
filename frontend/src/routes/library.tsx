import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { BookOpen, RefreshCw, Trash2 } from 'lucide-react'
import { RatingStars } from '#/features/library/components/RatingStars'
import { StatusControl } from '#/features/library/components/StatusControl'
import { useLibrary, useLibraryActions } from '#/features/library/hooks'
import { STATUS_LABELS } from '#/features/library/types'
import type { ReadingStatus } from '#/features/library/types'
import { ResponseBadge } from '#/features/sources/ResponseBadge'
import { Button } from '#/ui/Button'
import { Card } from '#/ui/Card'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { PageHeader } from '#/ui/PageHeader'
import { SegmentedControl } from '#/ui/SegmentedControl'

export const Route = createFileRoute('/library')({
  component: LibraryPage,
})

type Filter = 'all' | ReadingStatus

function formatDate(value: string): string {
  return new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function LibraryPage() {
  const library = useLibrary()
  const { update, remove, sync } = useLibraryActions()
  const [filter, setFilter] = useState<Filter>('all')

  const books = library.books
  const visible =
    filter === 'all' ? books : books.filter((book) => book.status === filter)
  const options = [
    { value: 'all' as const, label: `All · ${books.length}` },
    ...(Object.keys(STATUS_LABELS) as ReadingStatus[]).map((status) => ({
      value: status,
      label: `${STATUS_LABELS[status]} · ${books.filter((book) => book.status === status).length}`,
    })),
  ]
  const lastSynced = books
    .map((book) => book.syncedAt)
    .filter((value): value is string => !!value)
    .sort()
    .at(-1)

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Library"
        description="Your books, stored in Supabase and kept in sync with Open Library."
        actions={
          library.data && (
            <ResponseBadge
              elapsedMs={library.data.elapsedMs}
              outcomes={library.data.outcomes}
            />
          )
        }
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl<Filter>
          value={filter}
          options={options}
          onChange={setFilter}
        />
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {sync.data
            ? `${sync.data.updated} updated · ${sync.data.unchanged} unchanged · ${sync.data.failed} failed`
            : lastSynced && `Last synced ${formatDate(lastSynced)}`}
          <Button
            size="sm"
            variant="secondary"
            disabled={sync.isPending || books.length === 0}
            onClick={() => sync.mutate()}
          >
            <RefreshCw
              size={13}
              className={sync.isPending ? 'animate-spin' : undefined}
            />
            {sync.isPending ? 'Syncing…' : 'Sync with Open Library'}
          </Button>
        </div>
      </div>
      <div className="mb-4 space-y-2 empty:hidden">
        <ErrorMessage
          message={
            library.error?.message ??
            update.error?.message ??
            remove.error?.message ??
            sync.error?.message
          }
        />
      </div>
      <Card bodyClassName="p-0">
        {library.isPending ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Loading through the library proxy chain…
          </p>
        ) : visible.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Nothing here yet. Find books on{' '}
            <Link to="/" className="text-primary hover:underline">
              Discover
            </Link>
            .
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {visible.map((book) => (
              <li
                key={book.id}
                className="flex flex-wrap items-center gap-4 px-5 py-3 motion-safe:animate-pop"
              >
                <Link
                  to="/book/$workId"
                  params={{ workId: book.workId }}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <div className="grid h-14 w-10 shrink-0 place-items-center overflow-hidden rounded-sm bg-paper">
                    {book.coverUrl ? (
                      <img
                        src={book.coverUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <BookOpen size={14} className="text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-foreground hover:underline">
                      {book.title}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {[book.authors.join(', '), book.firstPublishYear]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </div>
                </Link>
                <StatusControl
                  value={book.status}
                  onChange={(status) =>
                    update.mutate({ id: book.id, changes: { status } })
                  }
                />
                <RatingStars
                  value={book.rating}
                  onChange={(rating) =>
                    update.mutate({ id: book.id, changes: { rating } })
                  }
                />
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove ${book.title}`}
                  onClick={() => remove.mutate(book.id)}
                >
                  <Trash2 size={14} />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
