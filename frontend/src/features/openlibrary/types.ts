export interface SearchHit {
  workId: string
  title: string
  authors: string[]
  firstPublishYear?: number
  coverUrl?: string
}

export interface SearchPage {
  items: SearchHit[]
  total: number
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
