import { http } from '#/lib/http'
import type { Book, CatalogPage } from './types'

export const catalogApi = {
  search: (search: string, page: number, free = false) =>
    http.get<CatalogPage>(
      `/catalog/search?${new URLSearchParams({ q: search, page: String(page), free: String(free) }).toString()}`,
    ),
  book: (workId: string) => http.get<Book>(`/catalog/books/${workId}`),
}
