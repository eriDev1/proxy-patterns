import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { cn } from './cn'

interface SegmentedOption<T extends string> {
  value: T
  label: ReactNode
  selectedClassName?: string
}

interface SegmentedControlProps<T extends string> {
  value: T
  options: readonly SegmentedOption<T>[]
  onChange: (value: T) => void
  className?: string
}

interface Pill {
  left: number
  width: number
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  className,
}: SegmentedControlProps<T>) {
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const [pill, setPill] = useState<Pill>()

  useLayoutEffect(() => {
    const active = buttons.current.get(value)
    if (active) setPill({ left: active.offsetLeft, width: active.offsetWidth })
  }, [value, options])

  return (
    <div
      className={cn(
        'relative inline-flex rounded-md border border-line-secondary bg-paper p-0.5',
        className,
      )}
      role="tablist"
    >
      {pill && (
        <span
          aria-hidden
          className="absolute top-0.5 bottom-0.5 left-0 rounded-sm bg-card shadow-xs ring-1 ring-line-secondary transition-[transform,width] duration-200 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(${pill.left}px)`, width: pill.width }}
        />
      )}
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            ref={(element) => {
              if (element) buttons.current.set(option.value, element)
              else buttons.current.delete(option.value)
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative h-7 rounded-sm px-3 text-sm font-medium transition-colors duration-200',
              selected
                ? (option.selectedClassName ?? 'text-foreground')
                : 'text-muted-foreground hover:text-foreground',
              selected && !pill && 'bg-card ring-1 ring-line-secondary',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
