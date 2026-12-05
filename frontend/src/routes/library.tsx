import {
  Link,
  createFileRoute,
  stripSearchParams,
  useNavigate,
} from '@tanstack/react-router'
import type { SearchSchemaInput } from '@tanstack/react-router'
import { pick } from '#/lib/search'
import { BookOpen, Trash2 } from 'lucide-react'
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

type Filter = 'all' | ReadingStatus

const FILTERS: readonly Filter[] = ['all', 'to_read', 'reading', 'done']

export const Route = createFileRoute('/library')({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput) => ({
    status: pick(search.status, FILTERS, 'all'),
  }),
  search: { middlewares: [stripSearchParams({ status: 'all' })] },
  component: LibraryPage,
})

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
  const { update, remove } = useLibraryActions()
  const { status: filter } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const setFilter = (status: Filter) => void navigate({ search: { status } })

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
        title="My library"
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
        <span className="text-xs text-muted-foreground">
          Synced daily from Open Library by pg_cron
          {lastSynced && ` · last run ${formatDate(lastSynced)}`}
        </span>
      </div>
      <div className="mb-4 space-y-2 empty:hidden">
        <ErrorMessage
          message={
            library.error?.message ??
            update.error?.message ??
            remove.error?.message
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
                    {book.progressPage && book.pageCount ? (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1 w-28 overflow-hidden rounded-full bg-paper">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{
                              width: `${(book.progressPage / book.pageCount) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {Math.round(
                            (book.progressPage / book.pageCount) * 100,
                          )}
                          %
                        </span>
                      </div>
                    ) : null}
                  </div>
                </Link>
                {book.progressPage ? (
                  <Link
                    to="/read/$workId"
                    params={{ workId: book.workId }}
                    search={{ page: book.progressPage }}
                    className="text-sm text-primary hover:underline"
                  >
                    Continue
                  </Link>
                ) : null}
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
