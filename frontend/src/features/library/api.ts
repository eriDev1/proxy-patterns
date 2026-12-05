import { http } from '#/lib/http'
import type { BookChanges, LibraryBook } from './types'

export const libraryKeys = { all: ['library'] as const }

export const libraryApi = {
  list: () => http.get<LibraryBook[]>('/library'),
  add: (workId: string) => http.post<LibraryBook>('/library', { workId }),
  update: (id: string, changes: BookChanges) =>
    http.patch<LibraryBook>(`/library/${id}`, changes),
  remove: (id: string) => http.delete<void>(`/library/${id}`),
}
