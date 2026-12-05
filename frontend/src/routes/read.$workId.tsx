import {
  Link,
  createFileRoute,
  stripSearchParams,
  useNavigate,
} from '@tanstack/react-router'
import type { SearchSchemaInput } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { BookmarkDialog } from '#/features/bookmarks/BookmarkDialog'
import { readerPageQuery } from '#/features/reader/api'
import { BookLoader } from '#/features/reader/BookLoader'
import { ResponseBadge } from '#/features/sources/ResponseBadge'
import { flag, integer, pick } from '#/lib/search'
import { Button } from '#/ui/Button'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { SegmentedControl } from '#/ui/SegmentedControl'
import { cn } from '#/ui/cn'

const SIZES = ['s', 'm', 'l'] as const

type Size = (typeof SIZES)[number]

const SIZE_CLASSES: Record<Size, string> = {
  s: 'text-[16px] leading-7',
  m: 'text-[18px] leading-8',
  l: 'text-[21px] leading-9',
}

const DEFAULTS = { page: 1, size: 'm' as Size, bookmark: false }

export const Route = createFileRoute('/read/$workId')({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput) => ({
    page: integer(search.page, DEFAULTS.page),
    size: pick(search.size, SIZES, DEFAULTS.size),
    bookmark: flag(search.bookmark),
  }),
  search: { middlewares: [stripSearchParams(DEFAULTS)] },
  component: ReaderPage,
})

function useFullscreen() {
  const [active, setActive] = useState(false)
  useEffect(() => {
    const update = () => setActive(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  const toggle = () =>
    void (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen())
  return { active, toggle }
}

function ReaderPage() {
  const { workId } = Route.useParams()
  const { page, size, bookmark } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const queryClient = useQueryClient()
  const fullscreen = useFullscreen()
  const reading = useQuery({
    ...readerPageQuery(workId, page),
    placeholderData: keepPreviousData,
  })
  const current = reading.data?.result
  const pageCount = current?.pageCount ?? 0
  const [slider, setSlider] = useState(page)

  const update = (patch: Partial<typeof DEFAULTS>, replace = false) =>
    void navigate({
      search: (previous) => ({ ...previous, ...patch }),
      replace,
    })

  const goTo = (next: number) => {
    if (next < 1 || (pageCount > 0 && next > pageCount)) return
    update({ page: next })
    window.scrollTo({ top: 0 })
  }

  useEffect(() => setSlider(page), [page])

  useEffect(() => {
    if (pageCount > page) {
      void queryClient.prefetchQuery(readerPageQuery(workId, page + 1))
    }
  }, [queryClient, workId, page, pageCount])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('input, textarea')
      ) {
        return
      }
      if (event.key === 'ArrowRight') goTo(page + 1)
      if (event.key === 'ArrowLeft') goTo(page - 1)
      if (event.key === 'f') fullscreen.toggle()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const edge =
    'fixed top-14 bottom-16 z-10 hidden w-[12vw] items-center text-muted-foreground/0 transition-colors hover:text-muted-foreground disabled:pointer-events-none lg:flex'

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="fixed inset-x-0 top-0 z-20 border-b border-line bg-background/90 backdrop-blur">
        <div className="flex h-12 items-center gap-3 px-4">
          <Link
            to="/book/$workId"
            params={{ workId }}
            aria-label="Back to the book"
            className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-paper hover:text-foreground"
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">
              {current?.title ?? 'Loading…'}
            </div>
            <div className="truncate text-xs text-muted-foreground">
              {current?.authors.join(', ')}
            </div>
          </div>
          {reading.data && (
            <div className="hidden sm:block">
              <ResponseBadge
                elapsedMs={reading.data.elapsedMs}
                outcomes={reading.data.outcomes}
              />
            </div>
          )}
          <SegmentedControl<Size>
            value={size}
            options={[
              { value: 's', label: <span className="text-xs">A</span> },
              { value: 'm', label: <span className="text-sm">A</span> },
              { value: 'l', label: <span className="text-base">A</span> },
            ]}
            onChange={(next) => update({ size: next }, true)}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={!current}
            onClick={() => update({ bookmark: true })}
          >
            <Bookmark size={13} />
            <span className="hidden sm:inline">Bookmark</span>
          </Button>
          <button
            type="button"
            onClick={fullscreen.toggle}
            aria-label={fullscreen.active ? 'Exit full screen' : 'Full screen'}
            title="Full screen (F)"
            className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-paper hover:text-foreground"
          >
            {fullscreen.active ? (
              <Minimize2 size={16} />
            ) : (
              <Maximize2 size={16} />
            )}
          </button>
        </div>
        <div className="h-0.5 bg-paper">
          <div
            className="h-full bg-primary transition-[width] duration-300"
            style={{
              width: pageCount ? `${(page / pageCount) * 100}%` : '0%',
            }}
          />
        </div>
      </header>

      <button
        type="button"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => goTo(page - 1)}
        className={cn(edge, 'left-0 justify-start pl-6')}
      >
        <ChevronLeft size={28} />
      </button>
      <button
        type="button"
        aria-label="Next page"
        disabled={page >= pageCount}
        onClick={() => goTo(page + 1)}
        className={cn(edge, 'right-0 justify-end pr-6')}
      >
        <ChevronRight size={28} />
      </button>

      <main className="px-6 pt-24 pb-32">
        <div className="mx-auto max-w-[68ch]">
          <ErrorMessage message={reading.error?.message} />
          {reading.isPending ? (
            <BookLoader />
          ) : (
            current && (
              <article
                key={current.page}
                className={cn(
                  'font-serif text-foreground motion-safe:animate-rise',
                  SIZE_CLASSES[size],
                  reading.isFetching && 'opacity-60',
                )}
              >
                {current.text.split('\n\n').map((paragraph, index) => (
                  <p key={index} className="mb-6">
                    {paragraph}
                  </p>
                ))}
              </article>
            )
          )}
        </div>
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-4 px-4">
          <Button
            variant="secondary"
            disabled={page <= 1}
            onClick={() => goTo(page - 1)}
          >
            <ChevronLeft size={14} />
            <span className="hidden sm:inline">Previous</span>
          </Button>
          <input
            type="range"
            aria-label="Go to page"
            min={1}
            max={Math.max(1, pageCount)}
            value={slider}
            disabled={!pageCount}
            onChange={(event) => setSlider(Number(event.target.value))}
            onPointerUp={() => goTo(slider)}
            onKeyUp={() => goTo(slider)}
            className="flex-1 accent-primary"
          />
          <span className="w-24 text-center text-xs text-muted-foreground tabular-nums">
            {pageCount ? `${slider} / ${pageCount}` : ''}
          </span>
          <Button disabled={page >= pageCount} onClick={() => goTo(page + 1)}>
            <span className="hidden sm:inline">Next</span>
            <ChevronRight size={14} />
          </Button>
        </div>
      </footer>

      <BookmarkDialog
        open={bookmark && current !== undefined}
        onClose={() => update({ bookmark: false }, true)}
        workId={workId}
        page={page}
      />
    </div>
  )
}
