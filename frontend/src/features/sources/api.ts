import { http } from '#/lib/http'
import type {
  CacheEntry,
  CacheEvent,
  SourceDescription,
  SourceName,
  WarmerStatus,
} from './types'

export const sourceKeys = {
  all: ['sources'] as const,
  list: ['sources', 'list'] as const,
  warmer: ['sources', 'warmer'] as const,
  entries: (name: SourceName) => ['sources', name, 'entries'] as const,
}

export interface EventPage {
  items: CacheEvent[]
  nextCursor: number | null
}

export interface EventPageQuery {
  cursor?: number
  before?: number
  source?: string
  type?: string
}

const query = (params: object) =>
  new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) =>
      value === undefined || value === '' ? [] : [[key, String(value)]],
    ),
  ).toString()

export const sourcesApi = {
  list: () => http.get<SourceDescription[]>('/sources'),
  warmer: () => http.get<WarmerStatus>('/sources/warmer'),
  entries: (name: SourceName) =>
    http.get<CacheEntry[]>(`/sources/${name}/entries`),
  configure: (
    name: SourceName,
    layer: number,
    patch: Record<string, number | string>,
  ) => http.patch<SourceDescription>(`/sources/${name}/layers/${layer}`, patch),
  clearCache: (name: SourceName) => http.delete<void>(`/sources/${name}/cache`),
  resetStats: (name: SourceName) => http.delete<void>(`/sources/${name}/stats`),
  recentEvents: (params: { after?: number; source?: string; limit?: number }) =>
    http.get<CacheEvent[]>(`/events/recent?${query(params)}`),
  eventPage: (params: EventPageQuery) =>
    http.get<EventPage>(`/events?${query(params)}`),
}
