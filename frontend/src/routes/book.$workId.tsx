import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, BookOpen, Plus, Trash2 } from 'lucide-react'
import { openLibraryApi } from '#/features/openlibrary/api'
import { RatingStars } from '#/features/readinglist/components/RatingStars'
import { StatusControl } from '#/features/readinglist/components/StatusControl'
import {
  useReadingList,
  useReadingListActions,
} from '#/features/readinglist/hooks'
import { ResponseBadge } from '#/features/sources/ResponseBadge'
import { measureRequest } from '#/features/sources/measureRequest'
import { Badge } from '#/ui/Badge'
import { Button } from '#/ui/Button'
import { Card } from '#/ui/Card'
import { ErrorMessage } from '#/ui/ErrorMessage'

export const Route = createFileRoute('/book/$workId')({
  component: BookPage,
})

function BookPage() {
  const { workId } = Route.useParams()
  const readingList = useReadingList()
  const { add, update, remove } = useReadingListActions()
  const entry = readingList.byWorkId.get(workId)

  const details = useQuery({
    queryKey: ['work', workId],
    queryFn: () => measureRequest('works', () => openLibraryApi.work(workId)),
    staleTime: 0,
  })

  const book = details.data?.result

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

      {details.isPending ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          Loading the book and its authors from openlibrary.org…
        </p>
      ) : (
        book && (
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
                  {[book.authors.join(', '), book.firstPublishDate]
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
                    onClick={() =>
                      add.mutate({
                        workId,
                        title: book.title,
                        authors: book.authors,
                        coverUrl: book.coverUrl,
                        firstPublishYear:
                          Number.parseInt(
                            book.firstPublishDate?.match(/\d{4}/)?.[0] ?? '',
                            10,
                          ) || undefined,
                      })
                    }
                  >
                    <Plus size={14} /> Add to reading list
                  </Button>
                )}
              </Card>

              <ErrorMessage
                message={add.error?.message ?? update.error?.message}
              />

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
        )
      )}
    </div>
  )
}
