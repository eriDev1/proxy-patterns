import { formatMs } from '#/lib/format'
import { primaryOutcome } from '#/features/sources/measureRequest'
import { cn } from '#/ui/cn'
import { outcomeBarClass } from '../outcomeStyles'
import type { PlaygroundRun } from '../usePlayground'

const CHART_HEIGHT = 140
const MIN_BAR_HEIGHT = 3

export function LatencyChart({
  runs,
  referenceMs,
}: {
  runs: PlaygroundRun[]
  referenceMs: number
}) {
  const ordered = [...runs].reverse()
  const scaleMax = Math.max(
    referenceMs * 1.25,
    ...ordered.map((run) => run.elapsedMs),
    1,
  )

  return (
    <div>
      <div className="relative" style={{ height: CHART_HEIGHT }}>
        {referenceMs > 0 && (
          <div
            className="absolute inset-x-0 border-t border-dashed border-line-secondary"
            style={{ bottom: (referenceMs / scaleMax) * CHART_HEIGHT }}
          >
            <span className="absolute -top-4 right-0 text-[11px] text-muted-foreground">
              simulated latency {formatMs(referenceMs)}
            </span>
          </div>
        )}
        <div className="absolute inset-0 flex items-end gap-1.5">
          {ordered.length === 0 && (
            <div className="grid h-full w-full place-items-center text-sm text-muted-foreground">
              Response times appear here
            </div>
          )}
          {ordered.map((run) => (
            <div
              key={run.id}
              title={`${formatMs(run.elapsedMs)} · ${primaryOutcome(run.outcomes)}`}
              className={cn(
                'max-w-8 flex-1 rounded-t-sm transition-all duration-500',
                outcomeBarClass[primaryOutcome(run.outcomes)],
              )}
              style={{
                height: Math.max(
                  MIN_BAR_HEIGHT,
                  (run.elapsedMs / scaleMax) * CHART_HEIGHT,
                ),
              }}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 flex gap-4 border-t border-line pt-3 text-xs text-muted-foreground">
        {(['MISS', 'HIT', 'STALE', 'COALESCED'] as const).map((outcome) => (
          <span key={outcome} className="flex items-center gap-1.5">
            <span
              className={cn('size-2 rounded-sm', outcomeBarClass[outcome])}
            />
            {outcome.charAt(0) + outcome.slice(1).toLowerCase()}
          </span>
        ))}
      </div>
    </div>
  )
}
