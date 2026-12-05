import { useEffect, useMemo, useRef, useState } from 'react'
import type { SourceName } from '#/features/sources/types'
import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { CornerDownLeft, Moon, Search, Trash2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { sourceKeys, sourcesApi } from '#/features/sources/api'
import { cn } from '#/ui/cn'
import { ALL_NAV_ITEMS } from './navigation'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  onToggleTheme: () => void
}

interface Command {
  id: string
  label: string
  hint: string
  icon: LucideIcon
  run: () => void | Promise<unknown>
}

export function CommandPalette({
  open,
  onClose,
  onToggleTheme,
}: CommandPaletteProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [term, setTerm] = useState('')
  const [selected, setSelected] = useState(0)

  const commands = useMemo<Command[]>(() => {
    const clear = (name: SourceName) => async () => {
      await sourcesApi.clearCache(name)
      await queryClient.invalidateQueries({ queryKey: sourceKeys.all })
    }
    return [
      ...ALL_NAV_ITEMS.map((item) => ({
        id: item.to,
        label: item.label,
        hint: item.description,
        icon: item.icon,
        run: () => navigate({ to: item.to }),
      })),
      {
        id: 'theme',
        label: 'Toggle theme',
        hint: 'Switch between light and dark',
        icon: Moon,
        run: onToggleTheme,
      },
      {
        id: 'clear-books',
        label: 'Clear book cache',
        hint: 'Invalidate every cached catalogue page',
        icon: Trash2,
        run: clear('books'),
      },
      {
        id: 'clear-openlibrary',
        label: 'Clear Open Library cache',
        hint: 'Invalidate every cached search',
        icon: Trash2,
        run: clear('openlibrary'),
      },
      {
        id: 'clear-works',
        label: 'Clear book details cache',
        hint: 'Invalidate every cached book page',
        icon: Trash2,
        run: clear('works'),
      },
    ]
  }, [navigate, onToggleTheme, queryClient])

  const matches = commands.filter((command) =>
    `${command.label} ${command.hint}`
      .toLowerCase()
      .includes(term.trim().toLowerCase()),
  )

  useEffect(() => {
    if (open) {
      setTerm('')
      setSelected(0)
      window.setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [open])

  if (!open) return null

  async function execute(command: Command | undefined) {
    if (!command) return
    onClose()
    await command.run()
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setSelected((index) => Math.min(index + 1, matches.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setSelected((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      void execute(matches[selected])
    } else if (event.key === 'Escape') {
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 px-4 pt-[15vh] backdrop-blur-[2px]"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-lg border border-line bg-card shadow-2xl"
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-2 border-b border-line px-3">
          <Search className="size-4 text-muted-foreground" />
          <input
            ref={inputRef}
            value={term}
            onChange={(event) => {
              setTerm(event.target.value)
              setSelected(0)
            }}
            placeholder="Jump to a page or run an action…"
            className="h-11 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>
        <ul className="max-h-80 overflow-y-auto p-1.5">
          {matches.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-muted-foreground">
              No results
            </li>
          )}
          {matches.map((command, index) => {
            const Icon = command.icon
            return (
              <li key={command.id}>
                <button
                  type="button"
                  onMouseEnter={() => setSelected(index)}
                  onClick={() => void execute(command)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-md px-3 py-2 text-left',
                    index === selected ? 'bg-primary-subtle' : 'hover:bg-paper',
                  )}
                >
                  <Icon
                    className={cn(
                      'size-4',
                      index === selected
                        ? 'text-primary'
                        : 'text-muted-foreground',
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">
                      {command.label}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {command.hint}
                    </span>
                  </span>
                  {index === selected && (
                    <CornerDownLeft className="size-3.5 text-muted-foreground" />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
