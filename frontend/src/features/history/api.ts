import { http } from '#/lib/http'
import type {
  BenchmarkRunRecord,
  CacheKeyStats,
  MinuteMetrics,
  SettingsChange,
} from './types'

export const historyKeys = {
  all: ['history'] as const,
  metrics: (source: string, minutes: number) =>
    ['history', 'metrics', source, minutes] as const,
  keys: (source: string) => ['history', 'keys', source] as const,
  benchmarks: ['history', 'benchmarks'] as const,
  settings: ['history', 'settings'] as const,
}

export const historyApi = {
  metrics: (source: string, minutes: number) =>
    http.get<MinuteMetrics[]>(
      `/history/metrics?source=${source}&minutes=${minutes}`,
    ),
  keys: (source: string) =>
    http.get<CacheKeyStats[]>(`/history/keys?source=${source}&limit=10`),
  benchmarks: () =>
    http.get<BenchmarkRunRecord[]>('/history/benchmarks?limit=20'),
  settings: () => http.get<SettingsChange[]>('/history/settings?limit=20'),
}
