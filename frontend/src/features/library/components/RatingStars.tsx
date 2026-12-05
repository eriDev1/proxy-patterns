import { Star } from 'lucide-react'
import { cn } from '#/ui/cn'

interface RatingStarsProps {
  value?: number
  disabled?: boolean
  onChange: (value: number | null) => void
}

export function RatingStars({
  value,
  disabled = false,
  onChange,
}: RatingStarsProps) {
  return (
    <div className="flex items-center" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star === 1 ? '' : 's'}`}
          disabled={disabled}
          onClick={() => onChange(value === star ? null : star)}
          className="p-0.5 text-line-secondary hover:text-miss disabled:cursor-not-allowed"
        >
          <Star
            size={15}
            className={cn(
              value !== undefined && star <= value && 'fill-miss text-miss',
            )}
          />
        </button>
      ))}
    </div>
  )
}
