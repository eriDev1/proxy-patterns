import { http } from '#/lib/http'
import type { SearchPage, WorkDetails } from './types'

export const openLibraryApi = {
  search: (search: string, page: number) =>
    http.get<SearchPage>(
      `/openlibrary/search?${new URLSearchParams({ q: search, page: String(page) }).toString()}`,
    ),
  work: (workId: string) =>
    http.get<WorkDetails>(`/openlibrary/works/${workId}`),
}
