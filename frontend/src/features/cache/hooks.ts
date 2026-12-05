import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cacheApi, cacheKeys } from './api'
import type { CacheSettings } from './types'

const liveOptions = { refetchInterval: 1000, staleTime: 0 } as const

export function useCacheOverview() {
  return useQuery({
    queryKey: cacheKeys.overview,
    queryFn: cacheApi.overview,
    ...liveOptions,
  })
}

export function useCacheEvents() {
  return useQuery({
    queryKey: cacheKeys.events,
    queryFn: () => cacheApi.events(),
    ...liveOptions,
  })
}

export function useCacheEntries() {
  return useQuery({
    queryKey: cacheKeys.entries,
    queryFn: cacheApi.entries,
    ...liveOptions,
  })
}

export function useCacheActions() {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: cacheKeys.all })

  const updateSettings = useMutation({
    mutationFn: (patch: Partial<CacheSettings>) =>
      cacheApi.updateSettings(patch),
    onSuccess: refresh,
  })
  const clear = useMutation({ mutationFn: cacheApi.clear, onSuccess: refresh })
  const resetStats = useMutation({
    mutationFn: cacheApi.resetStats,
    onSuccess: refresh,
  })

  return { updateSettings, clear, resetStats }
}
