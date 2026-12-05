import { http } from '#/lib/http'
import type { Book, CatalogPage } from './types'

export const catalogApi = {
  search: (search: string, page: number) =>
    http.get<CatalogPage>(
      `/catalog/search?${new URLSearchParams({ q: search, page: String(page) }).toString()}`,
    ),
  book: (workId: string) => http.get<Book>(`/catalog/books/${workId}`),
}
