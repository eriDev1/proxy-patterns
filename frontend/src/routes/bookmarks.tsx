import { Link, createFileRoute } from '@tanstack/react-router'
import { BookOpen, Bookmark as BookmarkIcon, Trash2 } from 'lucide-react'
import { useBookmarkActions, useBookmarks } from '#/features/bookmarks/hooks'
import type { Bookmark } from '#/features/bookmarks/api'
import { Button } from '#/ui/Button'
import { Card } from '#/ui/Card'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { PageHeader } from '#/ui/PageHeader'

export const Route = createFileRoute('/bookmarks')({
  component: BookmarksPage,
})

function groupByBook(bookmarks: Bookmark[]) {
  const groups = new Map<string, Bookmark[]>()
  for (const bookmark of bookmarks) {
    groups.set(bookmark.workId, [
      ...(groups.get(bookmark.workId) ?? []),
      bookmark,
    ])
  }
  return [...groups.values()]
}

function BookmarksPage() {
  const bookmarks = useBookmarks()
  const { remove } = useBookmarkActions()
  const groups = groupByBook(bookmarks.data ?? [])

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Bookmarks"
        description="Pages you saved while reading, with your notes."
      />
      <div className="space-y-4">
        <ErrorMessage
          message={bookmarks.error?.message ?? remove.error?.message}
        />
        {bookmarks.isPending ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Loading through the bookmarks proxy chain…
          </p>
        ) : groups.length === 0 ? (
          <Card bodyClassName="flex flex-col items-center gap-2 py-14 text-center">
            <BookmarkIcon className="size-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No bookmarks yet. Open a free book and press Bookmark while
              reading.
            </p>
          </Card>
        ) : (
          groups.map((group) => {
            const [first] = group
            return (
              <Card key={first.workId} bodyClassName="p-0">
                <div className="flex items-center gap-3 border-b border-line px-5 py-3">
                  <div className="grid h-12 w-9 shrink-0 place-items-center overflow-hidden rounded-sm bg-paper">
                    {first.coverUrl ? (
                      <img
                        src={first.coverUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <BookOpen size={14} className="text-muted-foreground" />
                    )}
                  </div>
                  <Link
                    to="/book/$workId"
                    params={{ workId: first.workId }}
                    className="truncate text-sm font-medium text-foreground hover:underline"
                  >
                    {first.title}
                  </Link>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {group.length} saved
                  </span>
                </div>
                <ul className="divide-y divide-line">
                  {group.map((bookmark) => (
                    <li
                      key={bookmark.id}
                      className="flex items-start gap-4 px-5 py-3 motion-safe:animate-pop"
                    >
                      <span className="mt-0.5 rounded-sm bg-primary-subtle px-1.5 py-0.5 text-xs font-medium text-primary tabular-nums">
                        p. {bookmark.page}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-foreground">
                          {bookmark.note || (
                            <span className="text-muted-foreground">
                              No note
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {new Date(bookmark.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <Link
                        to="/read/$workId"
                        params={{ workId: bookmark.workId }}
                        search={{ page: bookmark.page }}
                        className="text-sm text-primary hover:underline"
                      >
                        Open
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Delete bookmark"
                        onClick={() => remove.mutate(bookmark.id)}
                      >
                        <Trash2 size={13} />
                      </Button>
                    </li>
                  ))}
                </ul>
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}
