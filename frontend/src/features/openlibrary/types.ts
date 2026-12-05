export interface OpenLibraryBook {
  key: string
  title: string
  authors: string[]
  firstPublishYear?: number
  editionCount?: number
  coverUrl?: string
}

export interface OpenLibraryPage {
  items: OpenLibraryBook[]
  total: number
}

export interface OpenLibraryQuery {
  search: string
  page: number
}

export interface WorkDetails {
  workId: string
  title: string
  authors: string[]
  description?: string
  subjects: string[]
  firstPublishDate?: string
  coverUrl?: string
}

export function workIdOf(key: string): string {
  return key.split('/').pop() ?? key
}
