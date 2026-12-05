import { formatMs } from '#/lib/format'
import { primaryOutcome } from '#/features/cache/usePlayground'
import type {
  PlaygroundOutcome,
  PlaygroundRun,
} from '#/features/cache/usePlayground'

interface LatencyChartProps {
  runs: PlaygroundRun[]
  latencyMs: number
}

const barColors: Record<PlaygroundOutcome, string> = {
  HIT: 'bg-emerald-500',
  MISS: 'bg-amber-400',
  COALESCED: 'bg-violet-500',
}

const CHART_HEIGHT = 140
const MIN_BAR_HEIGHT = 3

export function LatencyChart({ runs, latencyMs }: LatencyChartProps) {
  const ordered = [...runs].reverse()
  const scaleMax = Math.max(
    latencyMs * 1.25,
    ...ordered.map((run) => run.elapsedMs),
    1,
  )
  const latencyLine = (latencyMs / scaleMax) * CHART_HEIGHT

  return (
    <div>
      <div className="relative" style={{ height: CHART_HEIGHT }}>
        <div
          className="absolute inset-x-0 border-t border-dashed border-zinc-300"
          style={{ bottom: latencyLine }}
        >
          <span className="absolute -top-4 right-0 text-[10px] text-zinc-400">
            simulated latency {formatMs(latencyMs)}
          </span>
        </div>
        <div className="absolute inset-0 flex items-end gap-1.5">
          {ordered.length === 0 && (
            <div className="flex h-full w-full items-center justify-center text-xs text-zinc-400">
              Response times appear here
            </div>
          )}
          {ordered.map((run) => (
            <div
              key={run.id}
              title={`${formatMs(run.elapsedMs)} · ${primaryOutcome(run.outcomes)}`}
              className={`flex-1 max-w-8 rounded-t-md transition-all duration-500 ${barColors[primaryOutcome(run.outcomes)]}`}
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
      <div className="mt-3 flex gap-4 border-t border-zinc-100 pt-3 text-[11px] text-zinc-500">
        <Legend color={barColors.MISS} label="Miss" />
        <Legend color={barColors.HIT} label="Hit" />
        <Legend color={barColors.COALESCED} label="Coalesced burst" />
      </div>
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2 w-2 rounded-sm ${color}`} />
      {label}
    </span>
  )
}
