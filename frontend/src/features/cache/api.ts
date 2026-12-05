import { api } from './api'
import type {
  CacheEntry,
  CacheEvent,
  CacheOverview,
  CacheSettings,
} from './types'

export const cacheApi = {
  overview: () => api.get<CacheOverview>('/cache'),
  events: (afterId = 0) =>
    api.get<CacheEvent[]>(`/cache/events?after=${afterId}`),
  entries: () => api.get<CacheEntry[]>('/cache/entries'),
  updateSettings: (patch: Partial<CacheSettings>) =>
    api.put<CacheSettings>('/cache/settings', patch),
  clear: (source?: string) =>
    api.delete<void>(source ? `/cache/${source}` : '/cache'),
  resetStats: () => api.delete<void>('/cache/stats'),
}
