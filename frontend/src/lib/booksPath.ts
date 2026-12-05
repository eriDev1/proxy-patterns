interface BooksPathOptions {
  search: string
  page: number
  pageSize: number
}

export function booksPath({
  search,
  page,
  pageSize,
}: BooksPathOptions): string {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  })
  if (search) params.set('search', search)
  return `/books?${params.toString()}`
}
