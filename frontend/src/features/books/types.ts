export interface Book {
  id: string
  title: string
  author: string
  isbn: string
  createdAt: string
}

export interface NewBook {
  title: string
  author: string
  isbn: string
}

export interface BookQuery {
  search: string
  page: number
  pageSize: number
}

export interface BookPage {
  items: Book[]
  total: number
}
