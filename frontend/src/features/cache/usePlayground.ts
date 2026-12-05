import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { libraryApi } from '#/features/library/api'
import { catalogApi } from '#/features/catalog/api'
import { bookmarksApi } from '#/features/bookmarks/api'
import { readerApi } from '#/features/reader/api'
import { measureRequest } from '#/features/sources/measureRequest'
import type { OutcomeCounts } from '#/features/sources/measureRequest'
import type { SourceName } from '#/features/sources/types'

export interface PlaygroundRun {
  id: number
  source: SourceName
  search: string
  requests: number
  elapsedMs: number
  total: number
  outcomes: OutcomeCounts
}

export interface RunRequest {
  search: string
  requests: number
}

const MAX_RUNS = 24

const FETCHERS: Record<
  SourceName,
  (search: string) => Promise<{ total: number }>
> = {
  catalog: (search) => catalogApi.search(search, 1),
  book: (search) =>
    catalogApi
      .book(search.toUpperCase() || 'OL27482W')
      .then(() => ({ total: 1 })),
  library: () => libraryApi.list().then((books) => ({ total: books.length })),
  text: (search) =>
    readerApi
      .page(search.toUpperCase() || 'OL66554W', 1)
      .then((page) => ({ total: page.pageCount })),
  bookmarks: () =>
    bookmarksApi.list().then((bookmarks) => ({ total: bookmarks.length })),
}

export function usePlayground(source: SourceName) {
  const [runs, setRuns] = useState<PlaygroundRun[]>([])

  const mutation = useMutation({
    mutationFn: async ({
      search,
      requests,
    }: RunRequest): Promise<PlaygroundRun> => {
      const fetchOnce = FETCHERS[source]
      const measured = await measureRequest(source, () =>
        Promise.all(Array.from({ length: requests }, () => fetchOnce(search))),
      )
      return {
        id: Date.now(),
        source,
        search,
        requests,
        elapsedMs: measured.elapsedMs,
        total: measured.result.at(0)?.total ?? 0,
        outcomes: measured.outcomes,
      }
    },
    onSuccess: (run) =>
      setRuns((previous) => [run, ...previous].slice(0, MAX_RUNS)),
  })

  return {
    runs: runs.filter((run) => run.source === source),
    latest: runs.find((run) => run.source === source),
    run: mutation.mutate,
    isRunning: mutation.isPending,
    error: mutation.error,
    clearRuns: () =>
      setRuns((previous) => previous.filter((run) => run.source !== source)),
  }
}
