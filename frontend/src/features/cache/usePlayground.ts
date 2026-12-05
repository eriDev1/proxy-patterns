import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { libraryApi } from '#/features/library/api'
import { openLibraryApi } from '#/features/openlibrary/api'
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
  library: (search) =>
    libraryApi.list(search).then((books) => ({ total: books.length })),
  openlibrary: (search) =>
    openLibraryApi.search(search || 'design patterns', 1),
  works: (search) =>
    openLibraryApi
      .work(search.toUpperCase() || 'OL27482W')
      .then(() => ({ total: 1 })),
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
