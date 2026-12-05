import { createIsomorphicFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'

const USER_COOKIE = 'user'

export const readSignedInEmail = createIsomorphicFn()
  .server(() => getCookie(USER_COOKIE))
  .client(() => {
    const value = document.cookie
      .split('; ')
      .find((cookie) => cookie.startsWith(`${USER_COOKIE}=`))
      ?.slice(USER_COOKIE.length + 1)
    return value ? decodeURIComponent(value) : undefined
  })
