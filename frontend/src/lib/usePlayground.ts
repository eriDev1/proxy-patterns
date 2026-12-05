import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import { booksPath } from './booksPath'
import { cacheApi } from './cacheApi'
import { queryKeys } from './queryKeys'
import { timed } from './timed'
import type { Book, CacheEvent } from './types'
import type { PaginatedResponse } from '#/types/api'

export type PlaygroundOutcome = 'HIT' | 'MISS' | 'COALESCED'

export type OutcomeCounts = Record<PlaygroundOutcome, number>

export interface PlaygroundRun {
  id: number
  search: string
  requests: number
  elapsedMs: number
  total: number
  outcomes: OutcomeCounts
}

interface RunRequest {
  search: string
  requests: number
}

const MAX_RUNS = 24
const SOURCE = 'books'

function countOutcomes(events: CacheEvent[]): OutcomeCounts {
  const counts: OutcomeCounts = { HIT: 0, MISS: 0, COALESCED: 0 }
  for (const event of events) {
    if (event.source === SOURCE && event.type in counts) {
      counts[event.type as PlaygroundOutcome] += 1
    }
  }
  return counts
}

export function primaryOutcome(outcomes: OutcomeCounts): PlaygroundOutcome {
  if (outcomes.MISS > 0) return 'MISS'
  if (outcomes.HIT > 0) return 'HIT'
  return 'COALESCED'
}

async function latestEventId(): Promise<number> {
  const events = await cacheApi.events()
  return events[0]?.id ?? 0
}

async function executeRun({
  search,
  requests,
}: RunRequest): Promise<PlaygroundRun> {
  const afterId = await latestEventId()
  const path = booksPath({ search, page: 1, pageSize: 10 })

  const { result, elapsedMs } = await timed(() =>
    Promise.all(
      Array.from({ length: requests }, () =>
        api.get<PaginatedResponse<Book>>(path),
      ),
    ),
  )

  const events = await cacheApi.events(afterId)
  return {
    id: Date.now(),
    search,
    requests,
    elapsedMs,
    total: result[0]?.total ?? 0,
    outcomes: countOutcomes(events),
  }
}

export function usePlayground() {
  const queryClient = useQueryClient()
  const [runs, setRuns] = useState<PlaygroundRun[]>([])

  const mutation = useMutation({
    mutationFn: executeRun,
    onSuccess: (run) => {
      setRuns((previous) => [run, ...previous].slice(0, MAX_RUNS))
      queryClient.invalidateQueries({ queryKey: queryKeys.cache })
    },
  })

  return {
    runs,
    latest: runs.at(0),
    run: mutation.mutate,
    isRunning: mutation.isPending,
    error: mutation.error,
    clearRuns: () => setRuns([]),
  }
}
