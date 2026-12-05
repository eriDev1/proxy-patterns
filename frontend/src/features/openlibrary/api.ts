import { http } from '#/lib/http'
import type { OpenLibraryPage, OpenLibraryQuery, WorkDetails } from './types'

export const openLibraryApi = {
  search: ({ search, page }: OpenLibraryQuery) =>
    http.get<OpenLibraryPage>(
      `/openlibrary/search?${new URLSearchParams({ q: search, page: String(page) }).toString()}`,
    ),
  work: (workId: string) => http.get<WorkDetails>(`/works/${workId}`),
}
