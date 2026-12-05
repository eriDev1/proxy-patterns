import {
  Link,
  createFileRoute,
  stripSearchParams,
  useNavigate,
} from '@tanstack/react-router'
import type { SearchSchemaInput } from '@tanstack/react-router'
import { flag } from '#/lib/search'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  BellPlus,
  BookOpen,
  BookOpenText,
  Plus,
  Trash2,
} from 'lucide-react'
import { useBookmarks } from '#/features/bookmarks/hooks'
import { ReminderForm } from '#/features/reminders/ReminderForm'
import { Modal } from '#/ui/Modal'
import { bookPreview, bookQuery } from '#/features/catalog/queries'
import { RatingStars } from '#/features/library/components/RatingStars'
import { StatusControl } from '#/features/library/components/StatusControl'
import { useLibrary, useLibraryActions } from '#/features/library/hooks'
import { ResponseBadge } from '#/features/sources/ResponseBadge'
import { Badge } from '#/ui/Badge'
import { Button } from '#/ui/Button'
import { Card } from '#/ui/Card'
import { ErrorMessage } from '#/ui/ErrorMessage'

export const Route = createFileRoute('/book/$workId')({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput) => ({
    remind: flag(search.remind),
  }),
  search: { middlewares: [stripSearchParams({ remind: false })] },
  component: BookPage,
})

function BookPage() {
  const { workId } = Route.useParams()
  const library = useLibrary()
  const { add, update, remove } = useLibraryActions()
  const entry = library.byWorkId.get(workId)

  const queryClient = useQueryClient()
  const details = useQuery(bookQuery(workId))
  const { remind: reminding } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const setReminding = (remind: boolean) =>
    void navigate({ search: { remind }, replace: !remind })
  const bookmarks = (useBookmarks().data ?? []).filter(
    (bookmark) => bookmark.workId === workId,
  )

  const book = details.data?.result ?? bookPreview(queryClient, workId)

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={14} /> Back to Discover
        </Link>
        {details.data && (
          <ResponseBadge
            elapsedMs={details.data.elapsedMs}
            outcomes={details.data.outcomes}
          />
        )}
      </div>

      <ErrorMessage message={details.error?.message} />

      {!book ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          Loading the book from the catalogue…
        </p>
      ) : (
        <div className="grid gap-8 md:grid-cols-[220px_1fr]">
          <div className="grid aspect-[2/3] place-items-center overflow-hidden rounded-lg border border-line bg-paper">
            {book.coverUrl ? (
              <img
                src={book.coverUrl}
                alt={book.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <BookOpen className="size-10 text-muted-foreground" />
            )}
          </div>
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold text-foreground">
                {book.title}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {[book.authors.join(', '), book.firstPublishYear]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>

            <Card bodyClassName="flex flex-wrap items-center gap-4 p-4">
              {entry ? (
                <>
                  <StatusControl
                    value={entry.status}
                    onChange={(status) =>
                      update.mutate({ id: entry.id, changes: { status } })
                    }
                  />
                  <RatingStars
                    value={entry.rating}
                    disabled={update.isPending}
                    onChange={(rating) =>
                      update.mutate({ id: entry.id, changes: { rating } })
                    }
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto"
                    onClick={() => remove.mutate(entry.id)}
                  >
                    <Trash2 size={13} /> Remove
                  </Button>
                </>
              ) : (
                <Button
                  disabled={add.isPending}
                  onClick={() => add.mutate(book)}
                >
                  <Plus size={14} /> Add to reading list
                </Button>
              )}
            </Card>

            <div className="flex flex-wrap gap-2">
              {book.gutenbergId ? (
                <Link
                  to="/read/$workId"
                  params={{ workId }}
                  search={{ page: entry?.progressPage ?? 1 }}
                  className="inline-flex h-8 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90"
                >
                  <BookOpenText size={14} />
                  {entry?.progressPage
                    ? `Continue reading · page ${entry.progressPage} of ${entry.pageCount}`
                    : 'Read the book'}
                </Link>
              ) : (
                <span className="inline-flex h-8 items-center text-xs text-muted-foreground">
                  The full text is not free for this book
                </span>
              )}
              <Button variant="secondary" onClick={() => setReminding(true)}>
                <BellPlus size={14} /> Remind me
              </Button>
            </div>

            <ErrorMessage
              message={add.error?.message ?? update.error?.message}
            />

            {bookmarks.length > 0 && (
              <Card title="Your bookmarks" bodyClassName="px-5 pb-4 pt-2">
                <ul className="space-y-2">
                  {bookmarks.map((bookmark) => (
                    <li key={bookmark.id} className="flex gap-3 text-sm">
                      <Link
                        to="/read/$workId"
                        params={{ workId }}
                        search={{ page: bookmark.page }}
                        className="shrink-0 text-primary tabular-nums hover:underline"
                      >
                        p. {bookmark.page}
                      </Link>
                      <span className="text-foreground">
                        {bookmark.note || 'No note'}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            <Modal
              open={reminding}
              onClose={() => setReminding(false)}
              title="Remind me to read"
            >
              <ReminderForm
                workId={workId}
                defaultMessage={`Read ${book.title}`}
                onDone={() => setReminding(false)}
              />
            </Modal>

            {details.isPending && (
              <div className="space-y-2" aria-label="Loading the description">
                {['w-full', 'w-11/12', 'w-4/5', 'w-2/3'].map((width) => (
                  <div
                    key={width}
                    className={`h-3 animate-pulse rounded-sm bg-paper ${width}`}
                  />
                ))}
              </div>
            )}

            {book.description && (
              <p className="text-sm leading-relaxed whitespace-pre-line text-foreground">
                {book.description}
              </p>
            )}

            {book.subjects.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {book.subjects.map((subject) => (
                  <Badge key={subject}>{subject}</Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
