import { http } from '#/lib/http'

export interface Bookmark {
  id: string
  workId: string
  title: string
  coverUrl?: string
  page: number
  note: string
  createdAt: string
}

export interface NewBookmark {
  workId: string
  page: number
  note: string
}

export const bookmarkKeys = { all: ['bookmarks'] as const }

export const bookmarksApi = {
  list: () => http.get<Bookmark[]>('/bookmarks'),
  add: (bookmark: NewBookmark) => http.post<Bookmark>('/bookmarks', bookmark),
  remove: (id: string) => http.delete<undefined>(`/bookmarks/${id}`),
}
