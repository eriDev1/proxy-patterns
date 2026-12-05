import { http } from '#/lib/http'
import type {
  NewReadingListEntry,
  ReadingListChanges,
  ReadingListEntry,
} from './types'

export const readingListKeys = { all: ['reading-list'] as const }

export const readingListApi = {
  list: () => http.get<ReadingListEntry[]>('/reading-list'),
  add: (entry: NewReadingListEntry) =>
    http.post<ReadingListEntry>('/reading-list', entry),
  update: (id: string, changes: ReadingListChanges) =>
    http.patch<ReadingListEntry>(`/reading-list/${id}`, changes),
  remove: (id: string) => http.delete<void>(`/reading-list/${id}`),
}
