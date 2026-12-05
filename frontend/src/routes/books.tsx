import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { BookOpen, Plus, Search, Timer } from 'lucide-react'
import { AddBookForm } from '#/features/books/components/AddBookForm'
import { BookTable } from '#/features/books/components/BookTable'
import { Pagination } from '#/features/books/components/Pagination'
import { useBookMutations, useBookPage } from '#/features/books/hooks'
import type { Book } from '#/features/books/types'
import { formatMs } from '#/lib/format'
import { useDebouncedValue } from '#/lib/useDebouncedValue'
import { Button } from '#/ui/Button'
import { ConfirmDialog } from '#/ui/ConfirmDialog'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { inputClass } from '#/ui/Field'
import { Modal } from '#/ui/Modal'
import { PageHeader } from '#/ui/PageHeader'

export const Route = createFileRoute('/books')({
  component: CataloguePage,
})

const PAGE_SIZE = 10

function CataloguePage() {
  const [searchInput, setSearchInput] = useState('')
  const [page, setPage] = useState(1)
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<Book | null>(null)

  const search = useDebouncedValue(searchInput.trim(), 300)
  const bookPage = useBookPage({ search, page, pageSize: PAGE_SIZE })
  const { add, remove } = useBookMutations()

  const books = bookPage.data?.result.items ?? []
  const total = bookPage.data?.result.total ?? 0
  const responseTime = bookPage.data?.elapsedMs

  function changeSearch(value: string) {
    setSearchInput(value)
    setPage(1)
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <PageHeader
        icon={BookOpen}
        title="Catalogue"
        count={total}
        description="Reads go through the CacheProxy. Adding or deleting a book invalidates it."
        actions={
          <>
            {responseTime !== undefined && (
              <span className="flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums text-zinc-500">
                <Timer size={13} />
                {formatMs(responseTime)}
              </span>
            )}
            <Button
              onClick={() => {
                add.reset()
                setAdding(true)
              }}
            >
              <Plus size={15} />
              Add book
            </Button>
          </>
        }
      />

      <div className="relative mb-4">
        <Search
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
        />
        <input
          value={searchInput}
          onChange={(event) => changeSearch(event.target.value)}
          placeholder="Search by title, author or ISBN…"
          className={`${inputClass} pl-9`}
        />
      </div>

      <div className="mb-4 empty:hidden">
        <ErrorMessage message={bookPage.error?.message} />
      </div>

      <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-xs">
        <BookTable
          books={books}
          isLoading={bookPage.isPending}
          onDelete={setDeleting}
        />
        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          onPageChange={setPage}
        />
      </div>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add book">
        <AddBookForm
          submitting={add.isPending}
          errorMessage={add.error?.message}
          onCancel={() => setAdding(false)}
          onSubmit={(book) =>
            add.mutate(book, { onSuccess: () => setAdding(false) })
          }
        />
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete book"
        message={
          deleting
            ? `Delete “${deleting.title}”? The cache is cleared afterwards.`
            : ''
        }
        loading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
        }
      />
    </div>
  )
}
