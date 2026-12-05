import { queryOptions } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { measureRequest } from '#/features/sources/measureRequest'
import type { MeasuredRequest } from '#/features/sources/measureRequest'
import { catalogApi } from './api'
import type { Book, CatalogPage } from './types'

export const bookQuery = (workId: string) =>
  queryOptions({
    queryKey: ['work', workId],
    queryFn: () => measureRequest('book', () => catalogApi.book(workId)),
    staleTime: 0,
  })

export function bookPreview(
  queryClient: QueryClient,
  workId: string,
): Book | undefined {
  const pages = queryClient.getQueriesData<MeasuredRequest<CatalogPage>>({
    queryKey: ['catalog'],
  })
  for (const [, page] of pages) {
    const found = page?.result.items.find((book) => book.workId === workId)
    if (found) return found
  }
  return queryClient
    .getQueryData<MeasuredRequest<Book[]>>(['library'])
    ?.result.find((book) => book.workId === workId)
}
