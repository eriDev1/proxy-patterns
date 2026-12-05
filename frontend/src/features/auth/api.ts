import { http } from '#/lib/http'

export interface Credentials {
  email: string
  password: string
}

export interface SignedIn {
  user: { id: string; email: string }
}

export const authApi = {
  login: (credentials: Credentials) =>
    http.post<SignedIn>('/auth/login', credentials),
  logout: () => http.post<undefined>('/auth/logout'),
}
