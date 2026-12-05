import { BRAND_ICON } from '#/layout/navigation'

const STEPS = [
  'Fetching the book from Project Gutenberg',
  'Splitting the text into pages',
  'Caching it so the next reader waits 1 ms',
]

const PACKETS = [0, 0.6, 1.2]

const pivot = {
  transformBox: 'view-box',
  transformOrigin: '250px 70px',
} as const

export function BookLoader() {
  const Brand = BRAND_ICON
  return (
    <div
      role="status"
      aria-label="Downloading the book"
      className="mx-auto flex max-w-md flex-col items-center py-10 text-center motion-safe:animate-rise"
    >
      <svg
        viewBox="0 0 300 130"
        className="w-full max-w-sm text-primary"
        aria-hidden
      >
        <g className="motion-safe:animate-float" style={pivot}>
          <path
            d="M22 74a16 16 0 0 1 4-31 22 22 0 0 1 41 6 13 13 0 0 1 2 25z"
            className="fill-paper stroke-line-secondary"
            strokeWidth="1.5"
          />
          <text
            x="46"
            y="92"
            textAnchor="middle"
            className="fill-muted-foreground"
            fontSize="8"
          >
            gutenberg.org
          </text>
        </g>

        <line
          x1="70"
          y1="62"
          x2="226"
          y2="62"
          className="stroke-line-secondary"
          strokeDasharray="3 5"
          strokeWidth="1.5"
        />
        {PACKETS.map((delay) => (
          <rect
            key={delay}
            x="62"
            y="58"
            width="10"
            height="8"
            rx="2"
            className="fill-primary motion-safe:animate-packet"
            style={{ animationDelay: `${delay}s` }}
          />
        ))}

        <circle
          cx="150"
          cy="62"
          r="20"
          className="fill-none stroke-hit motion-safe:animate-shield"
          strokeWidth="2"
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        />
        <path
          d="M150 44l14 5v10c0 9-6 15-14 18-8-3-14-9-14-18V49z"
          className="fill-card stroke-hit"
          strokeWidth="2"
        />
        <path
          d="M144 61l4 4 8-8"
          className="fill-none stroke-hit"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="150"
          y="92"
          textAnchor="middle"
          className="fill-muted-foreground"
          fontSize="8"
        >
          CacheProxy
        </text>

        <path
          d="M250 46c-8-4-16-4-24-1v34c8-3 16-3 24 1z"
          className="fill-paper stroke-line-secondary"
          strokeWidth="1.5"
        />
        <path
          d="M250 46c8-4 16-4 24-1v34c-8-3-16-3-24 1z"
          className="fill-paper stroke-line-secondary"
          strokeWidth="1.5"
        />
        <path
          d="M250 46c8-4 16-4 24-1v34c-8-3-16-3-24 1z"
          className="fill-card stroke-primary motion-safe:animate-leaf"
          strokeWidth="1.5"
          style={pivot}
        />
        <text
          x="250"
          y="96"
          textAnchor="middle"
          className="fill-muted-foreground"
          fontSize="8"
        >
          your reader
        </text>
      </svg>

      <div className="relative mt-6 h-5 w-full">
        {STEPS.map((step, index) => (
          <p
            key={step}
            className="absolute inset-x-0 text-sm font-medium text-foreground opacity-0 motion-safe:animate-step motion-reduce:first:opacity-100"
            style={{ animationDelay: `${index * 2.4}s` }}
          >
            {step}…
          </p>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        The first reader of a book waits for the download. Everyone after is
        served from the cache.
      </p>

      <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-xs text-muted-foreground">
        <span className="grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
          <Brand size={11} />
        </span>
        <span className="font-semibold text-foreground">UBT</span>
        <span>·</span>
        <span>Programimi i Avancuar</span>
      </div>
    </div>
  )
}
