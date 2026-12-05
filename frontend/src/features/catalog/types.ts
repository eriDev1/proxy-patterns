export interface Book {
  workId: string
  title: string
  authors: string[]
  coverUrl?: string
  firstPublishYear?: number
  description?: string
  subjects: string[]
  gutenbergId?: string
  syncedAt?: string
}

export interface CatalogPage {
  items: Book[]
  total: number
}
