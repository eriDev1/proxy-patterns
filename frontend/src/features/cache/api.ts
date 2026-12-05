import { http } from '#/lib/http'
import type {
  CacheEntry,
  CacheEvent,
  CacheOverview,
  CacheSettings,
} from './types'

export const cacheKeys = {
  all: ['cache'] as const,
  overview: ['cache', 'overview'] as const,
  events: ['cache', 'events'] as const,
  entries: ['cache', 'entries'] as const,
}

export const cacheApi = {
  overview: () => http.get<CacheOverview>('/cache'),
  events: (afterId = 0) =>
    http.get<CacheEvent[]>(`/cache/events?after=${afterId}`),
  entries: () => http.get<CacheEntry[]>('/cache/entries'),
  updateSettings: (patch: Partial<CacheSettings>) =>
    http.put<CacheSettings>('/cache/settings', patch),
  clear: () => http.delete<void>('/cache'),
  resetStats: () => http.delete<void>('/cache/stats'),
}
