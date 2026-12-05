import { createContext, useCallback, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { Bell, X } from 'lucide-react'

interface Toast {
  id: number
  title: string
  body?: string
}

const ToastContext = createContext<(toast: Omit<Toast, 'id'>) => void>(
  () => undefined,
)

const VISIBLE_MS = 8_000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const dismiss = (id: number) =>
    setToasts((current) => current.filter((toast) => toast.id !== id))
  const show = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random()
    setToasts((current) => [...current, { ...toast, id }].slice(-4))
    window.setTimeout(() => dismiss(id), VISIBLE_MS)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-80 flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex animate-rise gap-3 rounded-lg border border-line bg-card p-4 shadow-2xl"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary-subtle text-primary">
              <Bell size={15} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-foreground">
                {toast.title}
              </div>
              {toast.body && (
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {toast.body}
                </div>
              )}
            </div>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => dismiss(toast.id)}
              className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-paper hover:text-foreground"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
