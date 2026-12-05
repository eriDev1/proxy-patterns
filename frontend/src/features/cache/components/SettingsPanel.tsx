import { useState } from 'react'
import { RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '#/components/ui/Button'
import { RangeField } from '#/components/ui/RangeField'
import { formatMs } from '#/lib/format'
import { useCacheActions } from '#/lib/useCacheData'
import type { CacheSettings } from '#/lib/types'

interface SettingsPanelProps {
  settings: CacheSettings
  sources: string[]
  editable: boolean
}

export function SettingsPanel({
  settings,
  sources,
  editable,
}: SettingsPanelProps) {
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
        disabled={!editable}
        onChange={(ttlMs) => setDraft({ ...draft, ttlMs })}
      />
      <RangeField
        label="Simulated latency"
        value={draft.latencyMs}
        min={0}
        max={5000}
        step={100}
        format={formatMs}
        disabled={!editable}
        onChange={(latencyMs) => setDraft({ ...draft, latencyMs })}
      />
      <RangeField
        label="Max entries per source"
        value={draft.maxEntries}
        min={1}
        max={100}
        step={1}
        format={(value) => String(value)}
        disabled={!editable}
        onChange={(maxEntries) => setDraft({ ...draft, maxEntries })}
      />

      {editable ? (
        <>
          <Button
            className="w-full"
            disabled={!dirty || updateSettings.isPending}
            onClick={() => updateSettings.mutate(draft)}
          >
            {updateSettings.isPending ? 'Applying…' : 'Apply settings'}
          </Button>

          <div className="space-y-2 border-t border-zinc-100 pt-4">
            <p className="text-xs font-medium text-zinc-700">Maintenance</p>
            <div className="flex flex-wrap gap-2">
              {sources.map((source) => (
                <Button
                  key={source}
                  size="sm"
                  variant="secondary"
                  disabled={clear.isPending}
                  onClick={() => clear.mutate(source)}
                >
                  <Trash2 size={13} />
                  Clear {source}
                </Button>
              ))}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => resetStats.mutate()}
              >
                <RotateCcw size={13} />
                Reset stats
              </Button>
            </div>
          </div>
        </>
      ) : (
        <p className="rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-500">
          Only staff can change the cache configuration.
        </p>
      )}
    </div>
  )
}
