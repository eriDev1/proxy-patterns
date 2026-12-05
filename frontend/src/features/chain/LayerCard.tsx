import { useEffect, useState } from 'react'
import {
  Clock,
  Database,
  Gauge,
  LockKeyhole,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Layer, Setting } from '#/features/sources/types'
import { formatMs, formatPercent } from '#/lib/format'
import { cn } from '#/ui/cn'
import { RangeField } from '#/ui/RangeField'
import { SegmentedControl } from '#/ui/SegmentedControl'

const APPEARANCE: Record<string, { icon: LucideIcon; role: string }> = {
  MetricsProxy: { icon: Gauge, role: 'Smart reference: times every call' },
  CacheProxy: {
    icon: ShieldCheck,
    role: 'Caching proxy: TTL, stale-while-revalidate, coalescing',
  },
  AccessProxy: {
    icon: LockKeyhole,
    role: 'Protection proxy: only the signed-in owner',
  },
  RateLimitProxy: { icon: ShieldAlert, role: 'Protection proxy: token bucket' },
  LatencyProxy: {
    icon: Clock,
    role: 'Slow DataFetcher: sleeps before the real call',
  },
}

const STAT_LABELS: Record<string, string> = {
  hitRatio: 'Hit ratio',
  avgMissMs: 'Avg miss',
  avgMs: 'Avg',
  p50Ms: 'p50',
  p95Ms: 'p95',
  p99Ms: 'p99',
}

function formatStat(key: string, value: number): string {
  if (key === 'hitRatio') return formatPercent(value)
  if (key.endsWith('Ms')) return formatMs(value)
  return value.toLocaleString()
}

function formatSetting(setting: Setting, value: number): string {
  if (setting.unit === 'ms') return value === 0 ? 'off' : formatMs(value)
  return `${value}${setting.unit ?? ''}`
}

function SettingControl({
  setting,
  onCommit,
}: {
  setting: Setting
  onCommit: (value: number | string) => void
}) {
  const [draft, setDraft] = useState(setting.value)

  useEffect(() => setDraft(setting.value), [setting.value])

  useEffect(() => {
    if (draft === setting.value) return
    const id = window.setTimeout(() => onCommit(draft), 400)
    return () => window.clearTimeout(id)
  }, [draft, setting.value, onCommit])

  if (setting.options) {
    return (
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-foreground">{setting.label}</span>
        <SegmentedControl
          value={String(draft)}
          options={setting.options.map((option) => ({
            value: option,
            label: option.toUpperCase(),
          }))}
          onChange={setDraft}
        />
      </div>
    )
  }
  return (
    <RangeField
      label={setting.label}
      value={Number(draft)}
      min={setting.min ?? 0}
      max={Math.min(
        setting.max ?? 10_000,
        setting.unit === 'ms' ? 120_000 : 1_000,
      )}
      step={setting.step ?? 1}
      format={(value) => formatSetting(setting, value)}
      onChange={setDraft}
    />
  )
}

interface LayerCardProps {
  layer: Pick<Layer, 'kind' | 'label' | 'stats' | 'settings'>
  role?: string
  onConfigure?: (patch: Record<string, number | string>) => void
}

export function LayerCard({ layer, role, onConfigure }: LayerCardProps) {
  const appearance = APPEARANCE[layer.kind] ?? {
    icon: Database,
    role: 'RealSubject',
  }
  const Icon = appearance.icon
  const highlight = layer.kind === 'CacheProxy'
  const stats = Object.entries(layer.stats).flatMap(([key, value]) =>
    value === undefined || key === 'stale' || key === 'failures'
      ? []
      : [[key, value] as const],
  )

  return (
    <div
      className={cn(
        'rounded-lg border px-4 py-3',
        highlight
          ? 'border-primary/40 bg-primary-subtle'
          : 'border-line bg-card',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-64 flex-1 items-start gap-3">
          <span
            className={cn(
              'grid size-8 shrink-0 place-items-center rounded-md',
              highlight
                ? 'bg-primary text-primary-foreground'
                : 'bg-paper text-muted-foreground',
            )}
          >
            <Icon size={16} />
          </span>
          <div className="min-w-0">
            <div
              className={cn(
                'text-sm font-semibold',
                highlight ? 'text-primary' : 'text-foreground',
              )}
            >
              {layer.kind}
              <span className="font-normal text-muted-foreground">
                {' '}
                · {layer.label}
              </span>
            </div>
            <div className="text-xs text-muted-foreground">
              {role ?? appearance.role}
            </div>
          </div>
        </div>
        <dl className="flex flex-wrap gap-x-5 gap-y-1">
          {stats.map(([key, value]) => (
            <div key={key} className="text-right">
              <dt className="text-[11px] text-muted-foreground">
                {STAT_LABELS[key] ?? key}
              </dt>
              <dd className="text-sm font-semibold tabular-nums text-foreground">
                {formatStat(key, value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {onConfigure && layer.settings.length > 0 && (
        <div className="mt-3 grid gap-4 border-t border-line pt-3 sm:grid-cols-2">
          {layer.settings.map((setting) => (
            <SettingControl
              key={setting.key}
              setting={setting}
              onCommit={(value) => onConfigure({ [setting.key]: value })}
            />
          ))}
        </div>
      )}
    </div>
  )
}
