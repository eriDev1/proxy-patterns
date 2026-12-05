import { SegmentedControl } from '#/ui/SegmentedControl'
import { useSources } from './hooks'
import type { SourceName } from './types'

interface SourcePickerProps {
  value: SourceName
  onChange: (value: SourceName) => void
  only?: readonly SourceName[]
}

export function SourcePicker({ value, onChange, only }: SourcePickerProps) {
  const sources = useSources()
  const options = (sources.data ?? [])
    .filter((source) => !only || only.includes(source.name))
    .map((source) => ({ value: source.name, label: source.label }))
  if (options.length === 0) return null
  return (
    <SegmentedControl<SourceName>
      value={value}
      options={options}
      onChange={onChange}
    />
  )
}
