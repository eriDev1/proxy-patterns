import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import type { ColumnDef, PaginationState } from '@tanstack/react-table'
import { BookOpen, Pencil, Plus, Search, Timer, Trash2 } from 'lucide-react'
import { api } from '#/lib/api'
import { booksPath } from '#/lib/booksPath'
import { formatMs } from '#/lib/format'
import { timed } from '#/lib/timed'
import { queryKeys } from '#/lib/queryKeys'
import { useSessionQuery } from '#/lib/sessionQuery'
import type { Book } from '#/lib/types'
import type { PaginatedResponse } from '#/types/api'
import { DataTable } from '#/components/DataTable'
import { Modal } from '#/components/Modal'
import { ConfirmDialog } from '#/components/ConfirmDialog'
import { BookForm } from '#/components/BookForm'
import type { BookFormValues } from '#/components/BookForm'
import { Badge } from '#/components/ui/Badge'
import { Button } from '#/components/ui/Button'
import { ErrorMessage } from '#/components/ui/ErrorMessage'
import { inputClass } from '#/components/ui/Field'
import { PageHeader } from '#/components/ui/PageHeader'

export const Route = createFileRoute('/_authenticated/books')({
  component: BooksPage,
})

function BooksPage() {
  const { role } = useSessionQuery()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<Book | null>(null)
  const [deleting, setDeleting] = useState<Book | null>(null)

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [search])

  const booksQuery = useQuery({
    queryKey: queryKeys.books(
      search,
      pagination.pageIndex,
      pagination.pageSize,
    ),
    staleTime: 0,
    queryFn: () =>
      timed(() =>
        api.get<PaginatedResponse<Book>>(
          booksPath({
            search,
            page: pagination.pageIndex + 1,
            pageSize: pagination.pageSize,
          }),
        ),
      ),
  })

  function invalidateBooks() {
    queryClient.invalidateQueries({ queryKey: ['books'] })
  }

  const createMutation = useMutation({
    mutationFn: (values: BookFormValues) => api.post<Book>('/books', values),
    onSuccess: () => {
      invalidateBooks()
      setCreateOpen(false)
    },
  })

  const updateMutation = useMutation({
    mutationFn: (values: BookFormValues & { id: string }) =>
      api.put<Book>(`/books/${values.id}`, {
        title: values.title,
        author: values.author,
        isbn: values.isbn,
      }),
    onSuccess: () => {
      invalidateBooks()
      setEditing(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete<void>(`/books/${id}`),
    onSuccess: () => {
      invalidateBooks()
      setDeleting(null)
    },
  })

  const list = booksQuery.data?.result
  const responseTime = booksQuery.data?.elapsedMs
  const rows = list?.items ?? []
  const total = list?.total ?? 0

  const columns = useMemo<ColumnDef<Book>[]>(() => {
    const cols: ColumnDef<Book>[] = [
      {
        accessorKey: 'title',
        header: 'Title',
        cell: ({ getValue }) => (
          <span className="font-medium text-zinc-900">
            {getValue<string>()}
          </span>
        ),
      },
      {
        accessorKey: 'author',
        header: 'Author',
        cell: ({ getValue }) => (
          <span className="text-zinc-600">{getValue<string>()}</span>
        ),
      },
      {
        accessorKey: 'isbn',
        header: 'ISBN',
        cell: ({ getValue }) => (
          <span className="text-zinc-500 font-mono text-xs">
            {getValue<string>()}
          </span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge available={row.original.is_available} />
        ),
      },
      {
        accessorKey: 'created_at',
        header: 'Added',
        cell: ({ getValue }) => (
          <span className="text-xs text-zinc-500">
            {new Date(getValue<string>()).toLocaleDateString()}
          </span>
        ),
      },
    ]
    if (role === 'staff') {
      cols.push({
        id: 'actions',
        header: () => null,
        cell: ({ row }) => (
          <div className="text-right whitespace-nowrap">
            <button
              type="button"
              onClick={() => setEditing(row.original)}
              className="text-zinc-400 hover:text-indigo-600 p-1.5 rounded-lg hover:bg-indigo-50 mr-1"
              title="Edit"
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              onClick={() => setDeleting(row.original)}
              className="text-zinc-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50"
              title="Delete"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ),
      })
    }
    return cols
  }, [role])

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <PageHeader
        icon={BookOpen}
        title="Books"
        count={total}
        description="The catalogue is served through the CacheProxy"
        actions={
          <>
            {responseTime !== undefined && (
              <span className="flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums text-zinc-500">
                <Timer size={13} />
                {formatMs(responseTime)}
              </span>
            )}
            {role === 'staff' && (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus size={15} />
                Add book
              </Button>
            )}
          </>
        }
      />

      <div className="relative mb-4">
        <Search
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
        />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title, author or ISBN…"
          className={`${inputClass} pl-9`}
        />
      </div>

      <div className="mb-4 empty:hidden">
        <ErrorMessage message={booksQuery.error?.message} />
      </div>

      <DataTable<Book>
        data={rows}
        columns={columns}
        getRowId={(b) => b.id}
        isPending={booksQuery.isPending}
        emptyMessage="No books match your search"
        resetPageKey={search}
        rowCount={total}
        pagination={pagination}
        onPaginationChange={setPagination}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New book"
      >
        <BookForm
          submitting={createMutation.isPending}
          errorMessage={createMutation.error?.message ?? null}
          onCancel={() => setCreateOpen(false)}
          onSubmit={(values) => createMutation.mutate(values)}
        />
      </Modal>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Edit book"
      >
        {editing && (
          <BookForm
            initial={editing}
            submitting={updateMutation.isPending}
            errorMessage={updateMutation.error?.message ?? null}
            onCancel={() => setEditing(null)}
            onSubmit={(values) =>
              updateMutation.mutate({ id: editing.id, ...values })
            }
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete book"
        message={
          deleting
            ? `Delete "${deleting.title}"? This will also remove its borrow history.`
            : ''
        }
        loading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  )
}

function StatusBadge({ available }: { available: boolean }) {
  return (
    <Badge tone={available ? 'green' : 'amber'}>
      {available ? 'Available' : 'Borrowed'}
    </Badge>
  )
}
