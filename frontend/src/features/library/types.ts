import type { Book } from '#/features/catalog/types'

export type ReadingStatus = 'to_read' | 'reading' | 'done'

export interface LibraryBook extends Book {
  id: string
  status: ReadingStatus
  rating?: number
  progressPage?: number
  pageCount?: number
  addedAt: string
  updatedAt: string
}

export interface BookChanges {
  status?: ReadingStatus
  rating?: number | null
}

export const STATUS_LABELS: Record<ReadingStatus, string> = {
  to_read: 'To read',
  reading: 'Reading',
  done: 'Done',
}
