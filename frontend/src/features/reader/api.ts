import { queryOptions } from '@tanstack/react-query'
import { http } from '#/lib/http'
import { measureRequest } from '#/features/sources/measureRequest'

export interface ReaderPage {
  workId: string
  title: string
  authors: string[]
  page: number
  pageCount: number
  text: string
}

export const readerApi = {
  page: (workId: string, page: number) =>
    http.get<ReaderPage>(`/reader/${workId}/pages/${page}`),
}

export const readerPageQuery = (workId: string, page: number) =>
  queryOptions({
    queryKey: ['reader', workId, page],
    queryFn: () => measureRequest('text', () => readerApi.page(workId, page)),
    staleTime: 5 * 60 * 1000,
  })
