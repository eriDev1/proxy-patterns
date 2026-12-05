import { SegmentedControl } from '#/ui/SegmentedControl'
import type { SourceName } from './types'

const OPTIONS = [
  { value: 'books', label: 'Book catalogue' },
  { value: 'openlibrary', label: 'Open Library' },
] as const

interface SourcePickerProps {
  value: SourceName
  onChange: (value: SourceName) => void
}

export function SourcePicker({ value, onChange }: SourcePickerProps) {
  return (
    <SegmentedControl value={value} options={OPTIONS} onChange={onChange} />
  )
}
