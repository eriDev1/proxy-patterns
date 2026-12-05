interface RangeFieldProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  format: (value: number) => string
  hint?: string
  onChange: (value: number) => void
}

export function RangeField({
  label,
  value,
  min,
  max,
  step,
  format,
  hint,
  onChange,
}: RangeFieldProps) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium text-foreground">{label}</span>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {format(value)}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full"
      />
      {hint && (
        <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>
      )}
    </label>
  )
}
