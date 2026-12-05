import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { sourceKeys, sourcesApi } from './api'
import type { SettingsPatch, SourceName } from './types'

export function useSources() {
  return useQuery({
    queryKey: sourceKeys.list,
    queryFn: sourcesApi.list,
    refetchInterval: 5000,
    staleTime: 0,
  })
}

export function useSource(name: SourceName) {
  const query = useSources()
  return {
    ...query,
    source: query.data?.find((source) => source.name === name),
  }
}

export function useSourceEntries(name: SourceName) {
  return useQuery({
    queryKey: sourceKeys.entries(name),
    queryFn: () => sourcesApi.entries(name),
    refetchInterval: 2000,
    staleTime: 0,
  })
}

export function useSourceActions(name: SourceName) {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: sourceKeys.all })

  const updateSettings = useMutation({
    mutationFn: (patch: SettingsPatch) =>
      sourcesApi.updateSettings(name, patch),
    onSuccess: refresh,
  })
  const clearCache = useMutation({
    mutationFn: () => sourcesApi.clearCache(name),
    onSuccess: refresh,
  })
  const resetStats = useMutation({
    mutationFn: () => sourcesApi.resetStats(name),
    onSuccess: refresh,
  })

  return { updateSettings, clearCache, resetStats }
}
