import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { sourceKeys, sourcesApi } from './api'
import { summarize } from './summarize'
import type { SourceName } from './types'

export function useSources() {
  return useQuery({
    queryKey: sourceKeys.list,
    queryFn: sourcesApi.list,
    select: (sources) => sources.map(summarize),
    refetchInterval: 3000,
    staleTime: 0,
  })
}

export function useWarmer() {
  return useQuery({
    queryKey: sourceKeys.warmer,
    queryFn: sourcesApi.warmer,
    refetchInterval: 3000,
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
  const onSuccess = () =>
    queryClient.invalidateQueries({ queryKey: sourceKeys.all })

  return {
    configure: useMutation({
      mutationFn: ({
        layer,
        patch,
      }: {
        layer: number
        patch: Record<string, number | string>
      }) => sourcesApi.configure(name, layer, patch),
      onSuccess,
    }),
    clearCache: useMutation({
      mutationFn: () => sourcesApi.clearCache(name),
      onSuccess,
    }),
    resetStats: useMutation({
      mutationFn: () => sourcesApi.resetStats(name),
      onSuccess,
    }),
  }
}
