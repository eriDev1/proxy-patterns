export type ReadingStatus = 'to_read' | 'reading' | 'done'

export interface LibraryBook {
  id: string
  workId: string
  title: string
  authors: string[]
  coverUrl?: string
  firstPublishYear?: number
  description?: string
  subjects: string[]
  status: ReadingStatus
  rating?: number
  addedAt: string
  updatedAt: string
  syncedAt?: string
}

export type NewLibraryBook = Pick<
  LibraryBook,
  'workId' | 'title' | 'authors' | 'coverUrl' | 'firstPublishYear'
>

export interface BookChanges {
  status?: ReadingStatus
  rating?: number | null
}

export interface SyncResult {
  updated: number
  unchanged: number
  failed: number
}

export const STATUS_LABELS: Record<ReadingStatus, string> = {
  to_read: 'To read',
  reading: 'Reading',
  done: 'Done',
}
