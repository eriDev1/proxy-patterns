import { Moon, Search, Sun } from 'lucide-react'
import { useEventStream } from '#/features/events/EventStreamProvider'
import { cn } from '#/ui/cn'

interface TopBarProps {
  onOpenPalette: () => void
  onToggleTheme: () => void
}

export function TopBar({ onOpenPalette, onToggleTheme }: TopBarProps) {
  const { connected } = useEventStream()
  return (
    <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b border-line bg-background/90 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span
          className={cn(
            'size-2 rounded-full',
            connected ? 'bg-hit' : 'bg-danger',
          )}
        />
        {connected ? 'Live' : 'Reconnecting…'}
      </div>
      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenPalette}
          className="inline-flex h-8 items-center gap-2 rounded-md border border-line-secondary bg-card px-3 text-muted-foreground hover:text-foreground sm:w-60"
        >
          <Search className="size-4" />
          <span className="hidden flex-1 text-left text-sm sm:block">
            Search
          </span>
          <kbd className="hidden rounded-sm border border-line bg-paper px-1.5 text-xs sm:block">
            ⌘K
          </kbd>
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-paper hover:text-foreground"
        >
          <Sun className="hidden size-4 dark:block" />
          <Moon className="size-4 dark:hidden" />
        </button>
      </div>
    </header>
  )
}
