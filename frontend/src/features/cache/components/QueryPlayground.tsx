import { useState } from 'react'
import type { FormEvent } from 'react'
import { Search, Zap } from 'lucide-react'
import { Badge } from '#/components/ui/Badge'
import { Button } from '#/components/ui/Button'
import { ErrorMessage } from '#/components/ui/ErrorMessage'
import { inputClass } from '#/components/ui/Field'
import { formatMs } from '#/lib/format'
import { primaryOutcome } from '#/lib/usePlayground'
import type { PlaygroundRun } from '#/lib/usePlayground'
import { eventAppearance } from './eventAppearance'

const BURST_SIZE = 10

interface QueryPlaygroundProps {
  latest?: PlaygroundRun
  isRunning: boolean
  error: Error | null
  onRun: (request: { search: string; requests: number }) => void
}

export function QueryPlayground({
  latest,
  isRunning,
  error,
  onRun,
}: QueryPlaygroundProps) {
  const [search, setSearch] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    onRun({ search: search.trim(), requests: 1 })
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="flex flex-wrap gap-2">
        <div className="relative min-w-48 flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search books, e.g. tolkien"
            className={`${inputClass} pl-9`}
          />
        </div>
        <Button type="submit" disabled={isRunning}>
          {isRunning ? 'Fetching…' : 'Fetch'}
        </Button>
        <Button
          variant="secondary"
          disabled={isRunning}
          onClick={() => onRun({ search: search.trim(), requests: BURST_SIZE })}
        >
          <Zap size={14} />
          Burst ×{BURST_SIZE}
        </Button>
      </form>

      <ErrorMessage message={error?.message} />

      {latest ? <RunSummary run={latest} /> : <EmptySummary />}
    </div>
  )
}

function RunSummary({ run }: { run: PlaygroundRun }) {
  const outcome = primaryOutcome(run.outcomes)
  const appearance = eventAppearance[outcome]

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-zinc-50 px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="text-3xl font-semibold tracking-tight tabular-nums text-zinc-900">
          {formatMs(run.elapsedMs)}
        </span>
        <Badge tone={appearance.tone}>{appearance.label}</Badge>
      </div>
      <div className="text-right text-xs text-zinc-500">
        <div>
          {run.requests > 1
            ? `${run.requests} parallel requests · ${run.outcomes.MISS} miss · ${run.outcomes.COALESCED} coalesced · ${run.outcomes.HIT} hit`
            : `“${run.search || 'all books'}”`}
        </div>
        <div className="mt-0.5 text-zinc-400">{run.total} matching books</div>
      </div>
    </div>
  )
}

function EmptySummary() {
  return (
    <div className="rounded-xl border border-dashed border-zinc-200 px-4 py-5 text-center text-xs text-zinc-400">
      Run a query. The first call is slow, and the next one comes straight from
      the cache.
    </div>
  )
}
