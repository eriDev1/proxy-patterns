import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, BookOpen, Plus, Trash2 } from 'lucide-react'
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
  component: BookPage,
})

function BookPage() {
  const { workId } = Route.useParams()
  const library = useLibrary()
  const { add, update, remove } = useLibraryActions()
  const entry = library.byWorkId.get(workId)

  const queryClient = useQueryClient()
  const details = useQuery(bookQuery(workId))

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

            <ErrorMessage
              message={add.error?.message ?? update.error?.message}
            />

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
