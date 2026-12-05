export interface PaginatedResponse<T> {
  items: T[]
  total: number
}

export type MemberType = 'standard' | 'student' | 'premium'

export interface Book {
  id: string
  title: string
  author: string
  isbn: string
  is_available: boolean
  created_at: string
  updated_at: string
}

export interface Member {
  id: string
  name: string
  email: string
  member_type: MemberType
  created_at: string
  updated_at: string
}

export interface MemberBorrowHistoryEntry {
  id: string
  book_id: string
  book_title: string
  book_author: string
  book_isbn: string
  borrow_date: string
  due_date: string
  return_date: string | null
}

export interface BorrowReportItem {
  id: string
  book_id: string
  book_title: string
  book_author: string
  member_id: string
  member_name: string
  member_email: string
  member_type: string
  borrow_date: string
  due_date: string
  return_date: string | null
}

export interface BorrowRecord {
  id: string
  book_id: string
  member_id: string
  borrow_date: string
  due_date: string
  return_date: string | null
}

export interface MemberActiveBorrow {
  id: string
  book_id: string
  book_title: string
  book_author: string
  book_isbn: string
  borrow_date: string
  due_date: string
}

export type CacheEventType =
  | 'HIT'
  | 'MISS'
  | 'COALESCED'
  | 'STORE'
  | 'EXPIRED'
  | 'EVICT'
  | 'INVALIDATE'

export interface CacheEvent {
  id: number
  type: CacheEventType
  source: string
  key: string
  at: number
  durationMs?: number
}

export interface CacheSettings {
  ttlMs: number
  latencyMs: number
  maxEntries: number
}

export type CacheEventCounts = Record<CacheEventType, number>

export interface CacheStats {
  counts: CacheEventCounts
  hitRatio: number
  avgMissMs: number
}

export interface CacheOverview {
  sources: string[]
  settings: CacheSettings
  stats: CacheStats
}

export interface CacheEntry {
  source: string
  key: string
  storedAt: number
  expiresAt: number
  ttlRemainingMs: number
}
