import {
  HeadContent,
  Scripts,
  createRootRoute,
  redirect,
  useRouterState,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { readSignedInEmail } from '#/features/auth/session'
import { EventStreamProvider } from '#/features/events/EventStreamProvider'
import { AppShell } from '#/layout/AppShell'
import { QueryProvider } from '#/layout/QueryProvider'
import { ToastProvider } from '#/ui/Toast'
import { themeInitScript } from '#/layout/useTheme'

import appCss from '../styles.css?url'

export const Route = createRootRoute({
  beforeLoad: ({ location }) => {
    const signedIn = Boolean(readSignedInEmail())
    if (!signedIn && location.pathname !== '/login') {
      throw redirect({ to: '/login' })
    }
    if (signedIn && location.pathname === '/login') {
      throw redirect({ to: '/' })
    }
  },
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Bookshelf · Caching Proxy' },
    ],
    links: [
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
      },
      { rel: 'stylesheet', href: appCss },
    ],
    scripts: [{ children: themeInitScript }],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <QueryProvider>
          <Frame>{children}</Frame>
        </QueryProvider>
        <Scripts />
      </body>
    </html>
  )
}

function Frame({ children }: { children: ReactNode }) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  if (pathname === '/login') return children
  if (pathname.startsWith('/read/')) {
    return (
      <ToastProvider>
        <EventStreamProvider>{children}</EventStreamProvider>
      </ToastProvider>
    )
  }
  return (
    <ToastProvider>
      <EventStreamProvider>
        <AppShell>{children}</AppShell>
      </EventStreamProvider>
    </ToastProvider>
  )
}
