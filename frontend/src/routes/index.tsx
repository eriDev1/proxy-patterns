import {
  createFileRoute,
  stripSearchParams,
  useNavigate,
} from '@tanstack/react-router'
import type { SearchSchemaInput } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { BookOpenText, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { catalogApi } from '#/features/catalog/api'
import { BookCoverCard } from '#/features/catalog/components/BookCoverCard'
import type { Book } from '#/features/catalog/types'
import { useLibrary, useLibraryActions } from '#/features/library/hooks'
import { ResponseBadge } from '#/features/sources/ResponseBadge'
import { measureRequest } from '#/features/sources/measureRequest'
import { Button } from '#/ui/Button'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { inputClass } from '#/ui/Field'
import { PageHeader } from '#/ui/PageHeader'
import { cn } from '#/ui/cn'
import { flag, integer, text } from '#/lib/search'

const DEFAULTS = { q: 'design patterns', page: 1, free: false }

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput) => ({
    q: text(search.q, DEFAULTS.q).trim().toLowerCase(),
    page: integer(search.page, DEFAULTS.page, 1, 20),
    free: flag(search.free),
  }),
  search: { middlewares: [stripSearchParams(DEFAULTS)] },
  component: DiscoverPage,
})

const SUGGESTIONS = [
  'design patterns',
  'tolkien',
  'clean code',
  'dickens',
  'sherlock holmes',
]
const PAGE_SIZE = 12
const MAX_PAGE = 20

function DiscoverPage() {
  const { q: search, page, free } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const [input, setInput] = useState(search)
  const update = (patch: Partial<typeof DEFAULTS>) =>
    void navigate({ search: (previous) => ({ ...previous, ...patch }) })

  useEffect(() => setInput(search), [search])
  const library = useLibrary()
  const { add } = useLibraryActions()

  const results = useQuery({
    queryKey: ['catalog', search, page, free],
    queryFn: () =>
      measureRequest('catalog', () => catalogApi.search(search, page, free)),
    staleTime: 0,
    placeholderData: keepPreviousData,
  })

  function searchFor(term: string) {
    const next = term.trim().toLowerCase()
    if (!next) return
    update({ q: next, page: 1 })
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    searchFor(input)
  }

  function addToList(book: Book) {
    add.mutate(book)
  }

  const measured = results.data
  const pageCount = Math.min(
    MAX_PAGE,
    Math.ceil((measured?.result.total ?? 0) / PAGE_SIZE),
  )

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Discover"
        description="Search the catalogue in Supabase, imported every night from Open Library."
        actions={
          measured && (
            <ResponseBadge
              elapsedMs={measured.elapsedMs}
              outcomes={measured.outcomes}
            />
          )
        }
      />

      <form onSubmit={submit} className="mb-3 flex gap-2">
        <div className="relative flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          />
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Title, author or subject…"
            className={`${inputClass} pl-9`}
          />
        </div>
        <Button type="submit" disabled={results.isFetching}>
          {results.isFetching ? 'Searching…' : 'Search'}
        </Button>
      </form>

      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <button
          type="button"
          aria-pressed={free}
          onClick={() => {
            update({ free: !free, page: 1 })
          }}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors',
            free
              ? 'border-primary bg-primary-subtle text-primary'
              : 'border-line-secondary bg-card text-foreground hover:bg-paper',
          )}
        >
          <BookOpenText size={12} /> Free to read
        </button>
        <span className="mx-1 h-4 w-px bg-line" />
        Try:
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => searchFor(suggestion)}
            className="rounded-md border border-line-secondary bg-card px-2 py-0.5 text-xs text-foreground hover:bg-paper"
          >
            {suggestion}
          </button>
        ))}
      </div>

      <div className="mb-4 space-y-2 empty:hidden">
        <ErrorMessage message={results.error?.message} />
        <ErrorMessage message={add.error?.message} />
      </div>

      {results.isPending ? (
        <div
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6"
          aria-label="Loading results from the catalogue"
        >
          {Array.from({ length: PAGE_SIZE }, (_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-lg border border-line bg-card"
            >
              <div className="aspect-[2/3] animate-pulse bg-paper" />
              <div className="space-y-2 p-3">
                <div className="h-3 w-4/5 animate-pulse rounded-sm bg-paper" />
                <div className="h-3 w-1/2 animate-pulse rounded-sm bg-paper" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div
            className={`grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 ${results.isFetching ? 'opacity-60' : ''}`}
          >
            {measured?.result.items.map((book) => (
              <BookCoverCard
                key={book.workId}
                book={book}
                entry={library.byWorkId.get(book.workId)}
                adding={add.isPending && add.variables.workId === book.workId}
                onAdd={addToList}
              />
            ))}
          </div>
          {measured && measured.result.items.length === 0 && (
            <p className="py-16 text-center text-sm text-muted-foreground">
              {free ? (
                <>
                  No free books match “{search}”.{' '}
                  <button
                    type="button"
                    onClick={() => {
                      update({ q: '', page: 1 })
                    }}
                    className="font-medium text-primary hover:underline"
                  >
                    Browse all free books
                  </button>
                </>
              ) : (
                'No books found'
              )}
            </p>
          )}
          {pageCount > 1 && (
            <div className="mt-6 flex items-center justify-between text-sm text-muted-foreground">
              <span>
                {measured?.result.total.toLocaleString()}{' '}
                {search
                  ? `results for “${search}”`
                  : free
                    ? 'free books'
                    : 'books'}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => update({ page: page - 1 })}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={14} />
                </Button>
                <span className="tabular-nums">
                  {page} / {pageCount}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page >= pageCount}
                  onClick={() => update({ page: page + 1 })}
                  aria-label="Next page"
                >
                  <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
