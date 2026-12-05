import type { ReactNode } from 'react'
import { cn } from './cn'

export interface ChartSegment {
  value: number
  className: string
}

export interface ColumnDatum {
  label: string
  segments: ChartSegment[]
}

interface ColumnChartProps {
  data: ColumnDatum[]
  height?: number
  formatValue?: (value: number) => string
  emptyLabel?: string
}

export function ColumnChart({
  data,
  height = 160,
  formatValue = String,
  emptyLabel = 'No data yet',
}: ColumnChartProps) {
  const totals = data.map((datum) =>
    datum.segments.reduce((sum, segment) => sum + segment.value, 0),
  )
  const max = Math.max(2, Math.ceil(Math.max(0, ...totals) / 2) * 2)

  return (
    <div className="relative" style={{ height }}>
      <div className="absolute inset-0 flex flex-col justify-between">
        {[max, max / 2, 0].map((tick) => (
          <div key={tick} className="flex items-center gap-2">
            <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
              {formatValue(Math.round(tick))}
            </span>
            <span className="h-px flex-1 bg-line" />
          </div>
        ))}
      </div>
      <div className="absolute inset-y-0 right-0 left-12 flex items-end gap-[3px] pb-[7px]">
        {totals.every((total) => total === 0) && (
          <div className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">
            {emptyLabel}
          </div>
        )}
        {data.map((datum, index) => (
          <div
            key={datum.label}
            title={`${datum.label}: ${formatValue(totals[index])}`}
            className="flex min-w-0 flex-1 flex-col-reverse overflow-hidden rounded-t-sm"
            style={{ height: `${(totals[index] / max) * 100}%` }}
          >
            {datum.segments.map((segment, segmentIndex) => (
              <div
                key={segmentIndex}
                className={segment.className}
                style={{
                  height:
                    totals[index] === 0
                      ? 0
                      : `${(segment.value / totals[index]) * 100}%`,
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export interface BarListItem {
  label: ReactNode
  value: number
  display?: string
  className?: string
}

export function BarList({ items }: { items: BarListItem[] }) {
  const max = Math.max(1, ...items.map((item) => item.value))
  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li
          key={index}
          className="relative flex h-8 items-center justify-between rounded-sm px-2.5 text-sm"
        >
          <span
            className={cn(
              'absolute inset-y-0 left-0 rounded-sm',
              item.className ?? 'bg-primary-subtle',
            )}
            style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }}
          />
          <span className="relative truncate text-foreground">
            {item.label}
          </span>
          <span className="relative tabular-nums text-muted-foreground">
            {item.display ?? item.value}
          </span>
        </li>
      ))}
    </ul>
  )
}

export interface GroupedBarSeries {
  name: string
  className: string
}

export interface GroupedBarGroup {
  label: string
  values: number[]
}

interface GroupedBarsProps {
  series: GroupedBarSeries[]
  groups: GroupedBarGroup[]
  formatValue: (value: number) => string
}

export function GroupedBars({ series, groups, formatValue }: GroupedBarsProps) {
  const max = Math.max(1, ...groups.flatMap((group) => group.values))
  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <div key={group.label}>
          <div className="mb-1.5 text-xs font-medium text-muted-foreground">
            {group.label}
          </div>
          <div className="space-y-1">
            {series.map((item, index) => (
              <div key={item.name} className="flex items-center gap-3">
                <span className="w-14 shrink-0 text-xs text-muted-foreground">
                  {item.name}
                </span>
                <div className="h-4 flex-1 rounded-sm bg-paper">
                  <div
                    className={cn(
                      'h-full rounded-sm transition-[width] duration-500',
                      item.className,
                    )}
                    style={{
                      width: `${Math.max(1, ((group.values[index] ?? 0) / max) * 100)}%`,
                    }}
                  />
                </div>
                <span className="w-20 shrink-0 text-right text-xs tabular-nums text-foreground">
                  {formatValue(group.values[index] ?? 0)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
