import { useState } from 'react'
import { RotateCcw, Trash2 } from 'lucide-react'
import { useSourceActions } from '#/features/sources/hooks'
import type {
  EvictionPolicyName,
  SourceSummary,
} from '#/features/sources/types'
import { formatMs } from '#/lib/format'
import { Button } from '#/ui/Button'
import { Card } from '#/ui/Card'
import { ErrorMessage } from '#/ui/ErrorMessage'
import { RangeField } from '#/ui/RangeField'
import { SegmentedControl } from '#/ui/SegmentedControl'

const POLICIES = [
  { value: 'lru', label: 'LRU' },
  { value: 'lfu', label: 'LFU' },
  { value: 'fifo', label: 'FIFO' },
] as const

const POLICY_HINTS: Record<EvictionPolicyName, string> = {
  lru: 'Least recently used: evicts the entry nobody has read for the longest time.',
  lfu: 'Least frequently used: evicts the entry with the fewest reads, oldest first on ties.',
  fifo: 'First in, first out: evicts the oldest entry, no matter how often it is read.',
}

export function SourceSettingsForm({ source }: { source: SourceSummary }) {
  const { updateSettings, clearCache, resetStats } = useSourceActions(
    source.name,
  )
  const [draft, setDraft] = useState(source.settings)
  const update = (patch: Partial<typeof draft>) =>
    setDraft((current) => ({ ...current, ...patch }))
  const dirty = JSON.stringify(draft) !== JSON.stringify(source.settings)

  function apply() {
    const { latencyMs, ...rest } = draft
    updateSettings.mutate(latencyMs === null ? rest : { ...rest, latencyMs })
  }

  return (
    <Card title={source.label} description={source.description}>
      <div className="space-y-6">
        <section className="space-y-5">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            CacheProxy
          </h3>
          <RangeField
            label="Time to live"
            value={draft.ttlMs}
            min={1000}
            max={300_000}
            step={1000}
            format={formatMs}
            onChange={(ttlMs) => update({ ttlMs })}
          />
          <RangeField
            label="Stale-while-revalidate window"
            value={draft.staleWhileRevalidateMs}
            min={0}
            max={120_000}
            step={1000}
            format={(value) => (value === 0 ? 'off' : formatMs(value))}
            hint="After the TTL, serve the old value instantly and refresh it in the background for this long."
            onChange={(staleWhileRevalidateMs) =>
              update({ staleWhileRevalidateMs })
            }
          />
          <RangeField
            label="Max entries"
            value={draft.maxEntries}
            min={1}
            max={100}
            step={1}
            format={String}
            onChange={(maxEntries) => update({ maxEntries })}
          />
          <div>
            <div className="mb-2 text-sm font-medium text-foreground">
              Eviction policy
            </div>
            <SegmentedControl<EvictionPolicyName>
              value={draft.evictionPolicy}
              options={POLICIES}
              onChange={(evictionPolicy) => update({ evictionPolicy })}
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              {POLICY_HINTS[draft.evictionPolicy]}
            </p>
          </div>
        </section>

        <section className="space-y-5 border-t border-line pt-5">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            RateLimitProxy
          </h3>
          <RangeField
            label="Requests per second"
            value={draft.requestsPerSecond}
            min={1}
            max={100}
            step={1}
            format={String}
            onChange={(requestsPerSecond) => update({ requestsPerSecond })}
          />
          <RangeField
            label="Burst"
            value={draft.burst}
            min={1}
            max={200}
            step={1}
            format={String}
            onChange={(burst) => update({ burst })}
          />
        </section>

        {draft.latencyMs !== null && (
          <section className="space-y-5 border-t border-line pt-5">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Real fetcher
            </h3>
            <RangeField
              label="Simulated latency"
              value={draft.latencyMs}
              min={0}
              max={5000}
              step={100}
              format={formatMs}
              onChange={(latencyMs) => update({ latencyMs })}
            />
          </section>
        )}

        <ErrorMessage message={updateSettings.error?.message} />

        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5">
          <Button disabled={!dirty || updateSettings.isPending} onClick={apply}>
            {updateSettings.isPending ? 'Applying…' : 'Apply'}
          </Button>
          <Button
            variant="secondary"
            disabled={!dirty}
            onClick={() => setDraft(source.settings)}
          >
            Discard
          </Button>
          <span className="flex-1" />
          <Button
            variant="secondary"
            size="sm"
            disabled={clearCache.isPending}
            onClick={() => clearCache.mutate()}
          >
            <Trash2 size={13} /> Clear cache
          </Button>
          <Button variant="ghost" size="sm" onClick={() => resetStats.mutate()}>
            <RotateCcw size={13} /> Reset stats
          </Button>
        </div>
      </div>
    </Card>
  )
}
