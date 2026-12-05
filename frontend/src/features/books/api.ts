import { http } from '#/lib/http'
import type { Book, BookPage, BookQuery, NewBook } from './types'

export const bookKeys = {
  all: ['books'] as const,
  page: (query: BookQuery) => ['books', query] as const,
}

export function booksPath({ search, page, pageSize }: BookQuery): string {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  })
  if (search) params.set('search', search)
  return `/books?${params.toString()}`
}

export const booksApi = {
  list: (query: BookQuery) => http.get<BookPage>(booksPath(query)),
  add: (book: NewBook) => http.post<Book>('/books', book),
  remove: (id: string) => http.delete<void>(`/books/${id}`),
}
