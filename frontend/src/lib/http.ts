export function apiUrl(): string {
  const base = (import.meta.env.VITE_API_URL as string | undefined)?.trim()
  if (!base) {
    throw new Error(
      'Missing VITE_API_URL in frontend/.env, e.g. http://localhost:4000',
    )
  }
  return base.replace(/\/$/, '')
}

let refreshing: Promise<boolean> | undefined

function send(path: string, init: RequestInit = {}) {
  return fetch(`${apiUrl()}${path}`, {
    ...init,
    cache: 'no-store',
    credentials: 'include',
    headers: init.body ? { 'Content-Type': 'application/json' } : undefined,
  })
}

export function refreshSession(): Promise<boolean> {
  refreshing ??= send('/auth/refresh', { method: 'POST' })
    .then((response) => response.ok)
    .finally(() => (refreshing = undefined))
  return refreshing
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response = await send(path, init)
  if (response.status === 401 && !path.startsWith('/auth/')) {
    if (await refreshSession()) response = await send(path, init)
    else window.location.assign('/login')
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      message?: string
      error?: string
    }
    throw new Error(
      body.message ?? body.error ?? `Request failed with ${response.status}`,
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export const http = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}
