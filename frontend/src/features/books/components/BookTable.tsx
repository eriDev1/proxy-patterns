import { Trash2 } from 'lucide-react'
import type { Book } from '#/features/books/types'

interface BookTableProps {
  books: Book[]
  isLoading: boolean
  onDelete: (book: Book) => void
}

export function BookTable({ books, isLoading, onDelete }: BookTableProps) {
  if (isLoading) {
    return (
      <p className="py-12 text-center text-sm text-zinc-400">
        Loading… the first request is slow on purpose
      </p>
    )
  }

  if (books.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-zinc-400">
        No books match your search
      </p>
    )
  }

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-zinc-100 text-left text-xs font-medium uppercase tracking-wide text-zinc-400">
          <th className="px-5 py-3 font-medium">Title</th>
          <th className="px-5 py-3 font-medium">Author</th>
          <th className="px-5 py-3 font-medium">ISBN</th>
          <th className="px-5 py-3 font-medium">Added</th>
          <th className="px-5 py-3" />
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-100">
        {books.map((book) => (
          <tr key={book.id} className="group hover:bg-zinc-50/70">
            <td className="px-5 py-3 font-medium text-zinc-900">
              {book.title}
            </td>
            <td className="px-5 py-3 text-zinc-600">{book.author}</td>
            <td className="px-5 py-3 font-mono text-xs text-zinc-500">
              {book.isbn}
            </td>
            <td className="px-5 py-3 text-xs text-zinc-500">
              {new Date(book.createdAt).toLocaleDateString()}
            </td>
            <td className="px-5 py-3 text-right">
              <button
                type="button"
                onClick={() => onDelete(book)}
                aria-label={`Delete ${book.title}`}
                className="rounded-lg p-1.5 text-zinc-300 opacity-0 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
              >
                <Trash2 size={14} />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
