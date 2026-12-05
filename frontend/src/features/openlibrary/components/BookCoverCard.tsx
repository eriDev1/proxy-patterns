import { Link } from '@tanstack/react-router'
import { BookOpen, Check, Plus } from 'lucide-react'
import { STATUS_LABELS } from '#/features/library/types'
import type { LibraryBook } from '#/features/library/types'
import { Button } from '#/ui/Button'
import type { SearchHit } from '../types'

interface BookCoverCardProps {
  book: SearchHit
  entry?: LibraryBook
  adding: boolean
  onAdd: (book: SearchHit) => void
}

export function BookCoverCard({
  book,
  entry,
  adding,
  onAdd,
}: BookCoverCardProps) {
  const { workId } = book
  return (
    <div className="group flex flex-col overflow-hidden rounded-lg border border-line bg-card transition-colors hover:border-line-secondary">
      <Link to="/book/$workId" params={{ workId }} className="block">
        <div className="grid aspect-[2/3] place-items-center overflow-hidden bg-paper">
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
              <Check size={13} className="text-hit" />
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
