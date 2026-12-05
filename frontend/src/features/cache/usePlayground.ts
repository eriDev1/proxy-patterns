import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { booksApi } from '#/features/books/api'
import { timed } from '#/lib/timed'
import { cacheApi, cacheKeys } from './api'
import type { CacheEvent } from './types'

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

export interface RunRequest {
  search: string
  requests: number
}

const MAX_RUNS = 24

function isOutcome(type: string): type is PlaygroundOutcome {
  return type === 'HIT' || type === 'MISS' || type === 'COALESCED'
}

function countOutcomes(events: CacheEvent[]): OutcomeCounts {
  const counts: OutcomeCounts = { HIT: 0, MISS: 0, COALESCED: 0 }
  for (const event of events) {
    if (isOutcome(event.type)) counts[event.type] += 1
  }
  return counts
}

export function primaryOutcome(outcomes: OutcomeCounts): PlaygroundOutcome {
  if (outcomes.MISS > 0) return 'MISS'
  if (outcomes.HIT > 0) return 'HIT'
  return 'COALESCED'
}

async function executeRun({
  search,
  requests,
}: RunRequest): Promise<PlaygroundRun> {
  const latestEvents = await cacheApi.events()
  const afterId = latestEvents.at(0)?.id ?? 0
  const query = { search, page: 1, pageSize: 10 }

  const { result, elapsedMs } = await timed(() =>
    Promise.all(Array.from({ length: requests }, () => booksApi.list(query))),
  )

  const events = await cacheApi.events(afterId)
  return {
    id: Date.now(),
    search,
    requests,
    elapsedMs,
    total: result.at(0)?.total ?? 0,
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
      void queryClient.invalidateQueries({ queryKey: cacheKeys.all })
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
