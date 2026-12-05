import { http } from '#/lib/http'
import type {
  BookChanges,
  LibraryBook,
  NewLibraryBook,
  SyncResult,
} from './types'

export const libraryKeys = { all: ['library'] as const }

export const libraryApi = {
  list: (search = '') =>
    http.get<LibraryBook[]>(
      `/library${search ? `?search=${encodeURIComponent(search)}` : ''}`,
    ),
  add: (book: NewLibraryBook) => http.post<LibraryBook>('/library', book),
  update: (id: string, changes: BookChanges) =>
    http.patch<LibraryBook>(`/library/${id}`, changes),
  remove: (id: string) => http.delete<void>(`/library/${id}`),
  sync: () => http.post<SyncResult>('/library/sync', {}),
}
