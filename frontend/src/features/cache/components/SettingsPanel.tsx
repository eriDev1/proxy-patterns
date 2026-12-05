import { useState } from 'react'
import { RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '#/ui/Button'
import { RangeField } from '#/ui/RangeField'
import { formatMs } from '#/lib/format'
import { useCacheActions } from '#/features/cache/hooks'
import type { CacheSettings } from '#/features/cache/types'

interface SettingsPanelProps {
  settings: CacheSettings
}

export function SettingsPanel({ settings }: SettingsPanelProps) {
  const { updateSettings, clear, resetStats } = useCacheActions()
  const [draft, setDraft] = useState(settings)

  const dirty =
    draft.ttlMs !== settings.ttlMs ||
    draft.latencyMs !== settings.latencyMs ||
    draft.maxEntries !== settings.maxEntries

  return (
    <div className="space-y-5">
      <RangeField
        label="Time to live"
        value={draft.ttlMs}
        min={1000}
        max={120_000}
        step={1000}
        format={formatMs}
        onChange={(ttlMs) => setDraft({ ...draft, ttlMs })}
      />
      <RangeField
        label="Simulated latency"
        value={draft.latencyMs}
        min={0}
        max={5000}
        step={100}
        format={formatMs}
        onChange={(latencyMs) => setDraft({ ...draft, latencyMs })}
      />
      <RangeField
        label="Max entries"
        value={draft.maxEntries}
        min={1}
        max={100}
        step={1}
        format={String}
        onChange={(maxEntries) => setDraft({ ...draft, maxEntries })}
      />

      <Button
        className="w-full"
        disabled={!dirty || updateSettings.isPending}
        onClick={() => updateSettings.mutate(draft)}
      >
        {updateSettings.isPending ? 'Applying…' : 'Apply settings'}
      </Button>

      <div className="flex flex-wrap gap-2 border-t border-zinc-100 pt-4">
        <Button
          size="sm"
          variant="secondary"
          disabled={clear.isPending}
          onClick={() => clear.mutate()}
        >
          <Trash2 size={13} />
          Clear cache
        </Button>
        <Button size="sm" variant="ghost" onClick={() => resetStats.mutate()}>
          <RotateCcw size={13} />
          Reset stats
        </Button>
      </div>
    </div>
  )
}
