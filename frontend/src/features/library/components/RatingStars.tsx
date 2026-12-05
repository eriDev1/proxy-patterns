import { Star } from 'lucide-react'
import { cn } from '#/ui/cn'

interface RatingStarsProps {
  value?: number
  disabled?: boolean
  onChange: (value: number | null) => void
}

export function RatingStars({
  value = 0,
  disabled = false,
  onChange,
}: RatingStarsProps) {
  return (
    <div className="flex items-center" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star === 1 ? '' : 's'}`}
            disabled={disabled}
            onClick={() => onChange(value === star ? null : star)}
            className="p-0.5 text-line-secondary transition-transform hover:scale-110 hover:text-miss disabled:cursor-not-allowed"
          >
            <Star
              key={filled ? `on-${value}` : 'off'}
              size={15}
              style={{ animationDelay: `${(star - 1) * 45}ms` }}
              className={cn(
                filled && 'fill-miss text-miss motion-safe:animate-star',
              )}
            />
          </button>
        )
      })}
    </div>
  )
}
