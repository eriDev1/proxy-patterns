import { BookOpen } from 'lucide-react'
import type { OpenLibraryBook } from '../types'

export function BookCoverCard({ book }: { book: OpenLibraryBook }) {
  return (
    <a
      href={`https://openlibrary.org${book.key}`}
      target="_blank"
      rel="noreferrer"
      className="group flex flex-col overflow-hidden rounded-lg border border-line bg-card transition-colors hover:border-line-secondary"
    >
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
      <div className="space-y-0.5 p-3">
        <div className="line-clamp-2 text-sm font-medium text-foreground">
          {book.title}
        </div>
        <div className="truncate text-xs text-muted-foreground">
          {book.authors.join(', ') || 'Unknown author'}
        </div>
        <div className="text-xs text-muted-foreground">
          {[
            book.firstPublishYear,
            book.editionCount ? `${book.editionCount} editions` : undefined,
          ]
            .filter(Boolean)
            .join(' · ')}
        </div>
      </div>
    </a>
  )
}
