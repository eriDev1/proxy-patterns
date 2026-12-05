import { createIsomorphicFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'

const COOKIE_NAME = 'sidebar-collapsed'
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

export const readSidebarCollapsed = createIsomorphicFn()
  .server(() => getCookie(COOKIE_NAME) === 'true')
  .client(() => document.cookie.split('; ').includes(`${COOKIE_NAME}=true`))

export function writeSidebarCollapsed(collapsed: boolean): void {
  document.cookie = `${COOKIE_NAME}=${collapsed}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`
}
