import { Link } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { BookOpen, BookOpenText, Plus } from 'lucide-react'
import { StatusIcon } from '#/features/library/components/StatusIcon'
import { STATUS_COLORS } from '#/features/library/components/StatusControl'
import { STATUS_LABELS } from '#/features/library/types'
import type { LibraryBook } from '#/features/library/types'
import { Button } from '#/ui/Button'
import { bookQuery } from '../queries'
import type { Book } from '../types'

interface BookCoverCardProps {
  book: Book
  entry?: LibraryBook
  adding: boolean
  onAdd: (book: Book) => void
}

export function BookCoverCard({
  book,
  entry,
  adding,
  onAdd,
}: BookCoverCardProps) {
  const { workId } = book
  const queryClient = useQueryClient()
  const prefetch = () => void queryClient.prefetchQuery(bookQuery(workId))
  return (
    <div
      onMouseEnter={prefetch}
      onFocus={prefetch}
      className="group flex flex-col overflow-hidden rounded-lg border border-line bg-card transition-colors hover:border-line-secondary"
    >
      <Link to="/book/$workId" params={{ workId }} className="block">
        <div className="relative grid aspect-[2/3] place-items-center overflow-hidden bg-paper">
          {book.gutenbergId && (
            <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 rounded-sm bg-black/70 px-1.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
              <BookOpenText size={11} /> Free
            </span>
          )}
          {book.coverUrl ? (
            <img
              src={book.coverUrl}
              alt={book.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <BookOpen className="size-8 text-muted-foreground" />
          )}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <Link to="/book/$workId" params={{ workId }} className="space-y-0.5">
          <div className="line-clamp-2 text-sm font-medium text-foreground hover:underline">
            {book.title}
          </div>
          <div className="truncate text-xs text-muted-foreground">
            {book.authors.join(', ') || 'Unknown author'}
          </div>
          <div className="text-xs text-muted-foreground">
            {book.firstPublishYear ?? ''}
          </div>
        </Link>
        <div className="mt-auto">
          {entry ? (
            <span
              key={entry.status}
              className="inline-flex h-7 items-center gap-1.5 text-xs text-muted-foreground motion-safe:animate-pop"
            >
              <span className={STATUS_COLORS[entry.status]}>
                <StatusIcon status={entry.status} animate size={14} />
              </span>
              {STATUS_LABELS[entry.status]}
            </span>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              disabled={adding}
              onClick={() => onAdd(book)}
            >
              <Plus size={13} /> Add to list
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
