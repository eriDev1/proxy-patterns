import { SegmentedControl } from '#/ui/SegmentedControl'
import { STATUS_LABELS } from '../types'
import type { ReadingStatus } from '../types'
import { StatusIcon } from './StatusIcon'

export const STATUS_COLORS: Record<ReadingStatus, string> = {
  to_read: 'text-foreground',
  reading: 'text-primary',
  done: 'text-hit',
}

const STATUSES = Object.keys(STATUS_LABELS) as ReadingStatus[]

interface StatusControlProps {
  value: ReadingStatus
  onChange: (value: ReadingStatus) => void
}

export function StatusControl({ value, onChange }: StatusControlProps) {
  const options = STATUSES.map((status) => ({
    value: status,
    selectedClassName: STATUS_COLORS[status],
    label: (
      <span className="flex items-center gap-1.5">
        <StatusIcon
          key={status === value ? 'active' : 'idle'}
          status={status}
          animate={status === value}
        />
        {STATUS_LABELS[status]}
      </span>
    ),
  }))
  return (
    <SegmentedControl<ReadingStatus>
      value={value}
      options={options}
      onChange={onChange}
    />
  )
}
