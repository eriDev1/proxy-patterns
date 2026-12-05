import type { CSSProperties } from 'react'
import type { ReadingStatus } from '../types'

interface StatusIconProps {
  status: ReadingStatus
  animate?: boolean
  size?: number
}

const PAGE_LEFT = 'M12 7C10 5.5 7 5 4 5.5v12c3-.5 6 0 8 1.5'
const PAGE_RIGHT = 'M12 7c2-1.5 5-2 8-1.5v12c-3-.5-6 0-8 1.5'
const SPINE: CSSProperties = {
  transformOrigin: '12px 12px',
  transformBox: 'view-box',
}
const DRAWN: CSSProperties = { strokeDasharray: 1 }
const SPARKS = [0, 60, 120, 180, 240, 300].map((degrees) => {
  const angle = (degrees * Math.PI) / 180
  const point = (radius: number) =>
    [12 + radius * Math.sin(angle), 12 - radius * Math.cos(angle)].map(
      (value) => Math.round(value * 10) / 10,
    )
  return [...point(11), ...point(13.5)]
})

export function StatusIcon({
  status,
  animate = false,
  size = 15,
}: StatusIconProps) {
  const play = (className: string) =>
    animate ? `motion-safe:${className}` : undefined
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="shrink-0 overflow-visible"
    >
      {status === 'to_read' && (
        <path
          d="M7 3.5h10v17l-5-3.5-5 3.5z"
          className={play('animate-bookmark')}
        />
      )}
      {status === 'reading' && (
        <>
          <path d={PAGE_LEFT} />
          <path d={PAGE_RIGHT} />
          {animate && (
            <path
              d={PAGE_RIGHT}
              style={SPINE}
              className="motion-safe:animate-page-flip"
            />
          )}
        </>
      )}
      {status === 'done' && (
        <>
          <circle
            cx="12"
            cy="12"
            r="9"
            pathLength={1}
            style={DRAWN}
            className={play('animate-draw')}
          />
          <path
            d="m8 12.5 2.8 2.8L16.5 9.5"
            pathLength={1}
            style={{ ...DRAWN, animationDelay: '220ms' }}
            className={play('animate-draw')}
          />
          {animate &&
            SPARKS.map(([x1, y1, x2, y2]) => (
              <line
                key={`${x1}-${y1}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                strokeWidth={1.5}
                style={{ ...SPINE, animationDelay: '380ms' }}
                className="opacity-0 motion-safe:animate-burst motion-reduce:hidden"
              />
            ))}
        </>
      )}
    </svg>
  )
}
