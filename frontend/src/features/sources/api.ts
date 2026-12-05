import { http } from '#/lib/http'
import type {
  CacheEntry,
  CacheEvent,
  SettingsPatch,
  SourceName,
  SourceSettings,
  SourceSummary,
} from './types'

export const sourceKeys = {
  all: ['sources'] as const,
  list: ['sources', 'list'] as const,
  entries: (name: SourceName) => ['sources', name, 'entries'] as const,
}

interface EventQuery {
  after?: number
  source?: SourceName
  limit?: number
}

function eventsPath({ after = 0, source, limit }: EventQuery): string {
  const params = new URLSearchParams({ after: String(after) })
  if (source) params.set('source', source)
  if (limit) params.set('limit', String(limit))
  return `/events?${params.toString()}`
}

export const sourcesApi = {
  list: () => http.get<SourceSummary[]>('/sources'),
  entries: (name: SourceName) =>
    http.get<CacheEntry[]>(`/sources/${name}/entries`),
  updateSettings: (name: SourceName, patch: SettingsPatch) =>
    http.put<SourceSettings>(`/sources/${name}/settings`, patch),
  clearCache: (name: SourceName) => http.delete<void>(`/sources/${name}/cache`),
  resetStats: (name: SourceName) => http.delete<void>(`/sources/${name}/stats`),
  events: (query: EventQuery = {}) => http.get<CacheEvent[]>(eventsPath(query)),
}
