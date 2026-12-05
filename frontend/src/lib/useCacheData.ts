import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cacheApi } from './cacheApi'
import { queryKeys } from './queryKeys'
import type { CacheSettings } from './types'

const LIVE_REFRESH_MS = 1000

const liveOptions = {
  refetchInterval: LIVE_REFRESH_MS,
  staleTime: 0,
} as const

export function useCacheOverview() {
  return useQuery({
    queryKey: queryKeys.cacheOverview,
    queryFn: cacheApi.overview,
    ...liveOptions,
  })
}

export function useCacheEvents() {
  return useQuery({
    queryKey: queryKeys.cacheEvents,
    queryFn: () => cacheApi.events(),
    ...liveOptions,
  })
}

export function useCacheEntries() {
  return useQuery({
    queryKey: queryKeys.cacheEntries,
    queryFn: cacheApi.entries,
    ...liveOptions,
  })
}

export function useCacheActions() {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.cache })

  const updateSettings = useMutation({
    mutationFn: (patch: Partial<CacheSettings>) =>
      cacheApi.updateSettings(patch),
    onSuccess: refresh,
  })

  const clear = useMutation({
    mutationFn: (source?: string) => cacheApi.clear(source),
    onSuccess: refresh,
  })

  const resetStats = useMutation({
    mutationFn: cacheApi.resetStats,
    onSuccess: refresh,
  })

  return { updateSettings, clear, resetStats }
}
