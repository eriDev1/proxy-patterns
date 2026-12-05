import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { BookOpen, Trash2 } from 'lucide-react'
import { RatingStars } from '#/features/readinglist/components/RatingStars'
import { StatusControl } from '#/features/readinglist/components/StatusControl'
import {
  useReadingList,
  useReadingListActions,
} from '#/features/readinglist/hooks'
import { STATUS_LABELS } from '#/features/readinglist/types'
import type { ReadingStatus } from '#/features/readinglist/types'
import { Button } from '#/ui/Button'
import { Card } from '#/ui/Card'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { PageHeader } from '#/ui/PageHeader'
import { SegmentedControl } from '#/ui/SegmentedControl'

export const Route = createFileRoute('/list')({
  component: ReadingListPage,
})

type Filter = 'all' | ReadingStatus

function ReadingListPage() {
  const readingList = useReadingList()
  const { update, remove } = useReadingListActions()
  const [filter, setFilter] = useState<Filter>('all')

  const entries = readingList.data ?? []
  const count = (status: ReadingStatus) =>
    entries.filter((entry) => entry.status === status).length
  const visible =
    filter === 'all'
      ? entries
      : entries.filter((entry) => entry.status === filter)
  const options = [
    { value: 'all' as const, label: `All · ${entries.length}` },
    ...(Object.keys(STATUS_LABELS) as ReadingStatus[]).map((status) => ({
      value: status,
      label: `${STATUS_LABELS[status]} · ${count(status)}`,
    })),
  ]

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Reading list"
        description="Books you saved from Discover, stored in Supabase."
      />
      <div className="mb-4">
        <SegmentedControl<Filter>
          value={filter}
          options={options}
          onChange={setFilter}
        />
      </div>
      <div className="mb-4 empty:hidden">
        <ErrorMessage
          message={
            readingList.error?.message ??
            update.error?.message ??
            remove.error?.message
          }
        />
      </div>
      <Card bodyClassName="p-0">
        {readingList.isPending ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Loading…
          </p>
        ) : visible.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Nothing here yet. Find books on{' '}
            <Link to="/" className="text-primary hover:underline">
              Discover
            </Link>
            .
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {visible.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center gap-4 px-5 py-3"
              >
                <Link
                  to="/book/$workId"
                  params={{ workId: entry.workId }}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <div className="grid h-14 w-10 shrink-0 place-items-center overflow-hidden rounded-sm bg-paper">
                    {entry.coverUrl ? (
                      <img
                        src={entry.coverUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <BookOpen size={14} className="text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-foreground hover:underline">
                      {entry.title}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {[entry.authors.join(', '), entry.firstPublishYear]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </div>
                </Link>
                <StatusControl
                  value={entry.status}
                  onChange={(status) =>
                    update.mutate({ id: entry.id, changes: { status } })
                  }
                />
                <RatingStars
                  value={entry.rating}
                  onChange={(rating) =>
                    update.mutate({ id: entry.id, changes: { rating } })
                  }
                />
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove ${entry.title}`}
                  onClick={() => remove.mutate(entry.id)}
                >
                  <Trash2 size={14} />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
