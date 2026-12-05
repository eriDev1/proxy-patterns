import { useState } from 'react'
import type { FormEvent } from 'react'
import { Search, Zap } from 'lucide-react'
import { formatMs } from '#/lib/format'
import { eventAppearance } from '#/features/events/eventAppearance'
import { primaryOutcome } from '#/features/sources/measureRequest'
import { Badge } from '#/ui/Badge'
import { Button } from '#/ui/Button'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { inputClass } from '#/ui/Field'
import type { PlaygroundRun, RunRequest } from '../usePlayground'

const BURST_SIZE = 10

interface QueryPlaygroundProps {
  placeholder: string
  latest?: PlaygroundRun
  isRunning: boolean
  error: Error | null
  onRun: (request: RunRequest) => void
}

export function QueryPlayground({
  placeholder,
  latest,
  isRunning,
  error,
  onRun,
}: QueryPlaygroundProps) {
  const [search, setSearch] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    onRun({ search: search.trim().toLowerCase(), requests: 1 })
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="flex flex-wrap gap-2">
        <div className="relative min-w-48 flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={placeholder}
            className={`${inputClass} pl-9`}
          />
        </div>
        <Button type="submit" disabled={isRunning}>
          {isRunning ? 'Fetching…' : 'Fetch'}
        </Button>
        <Button
          variant="secondary"
          disabled={isRunning}
          onClick={() =>
            onRun({ search: search.trim().toLowerCase(), requests: BURST_SIZE })
          }
        >
          <Zap size={14} />
          Burst ×{BURST_SIZE}
        </Button>
      </form>

      <ErrorMessage message={error?.message} />

      {latest ? (
        <RunSummary run={latest} />
      ) : (
        <div className="rounded-md border border-dashed border-line-secondary px-4 py-5 text-center text-sm text-muted-foreground">
          Run a query. The first call is slow, and the next one comes straight
          from the cache.
        </div>
      )}
    </div>
  )
}

function RunSummary({ run }: { run: PlaygroundRun }) {
  const appearance = eventAppearance[primaryOutcome(run.outcomes)]
  const { HIT, MISS, STALE, COALESCED } = run.outcomes
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-md bg-paper px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="text-3xl font-semibold tabular-nums text-foreground">
          {formatMs(run.elapsedMs)}
        </span>
        <Badge tone={appearance.tone}>{appearance.label}</Badge>
      </div>
      <div className="text-right text-sm text-muted-foreground">
        <div>
          {run.requests > 1
            ? `${run.requests} parallel requests · ${MISS} miss · ${COALESCED} coalesced · ${HIT + STALE} hit`
            : `“${run.search || 'all'}”`}
        </div>
        <div className="text-xs">
          {run.total.toLocaleString()} matching results
        </div>
      </div>
    </div>
  )
}
