import { SegmentedControl } from '#/ui/SegmentedControl'
import { STATUS_LABELS } from '../types'
import type { ReadingStatus } from '../types'

const OPTIONS = (Object.keys(STATUS_LABELS) as ReadingStatus[]).map(
  (status) => ({
    value: status,
    label: STATUS_LABELS[status],
  }),
)

interface StatusControlProps {
  value: ReadingStatus
  onChange: (value: ReadingStatus) => void
}

export function StatusControl({ value, onChange }: StatusControlProps) {
  return (
    <SegmentedControl<ReadingStatus>
      value={value}
      options={OPTIONS}
      onChange={onChange}
    />
  )
}
