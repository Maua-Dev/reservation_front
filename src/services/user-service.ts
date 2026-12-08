import { User } from '@/app/types/user'
import { api } from '@/infrastructure/http/api'
import { decodeJwtPayload } from '@/utils/jwt'

/** Body de POST /login e POST /refresh */
export interface AuthTokensResponse {
  access_token: string
  user: {
    name: string
    role: string
  }
  message?: string
}

export type AuthSession = {
  accessToken: string
  user: User
  message: string
}

const USER_STORAGE_KEY = 'user'

function mapAuthResponse(data: AuthTokensResponse): AuthSession {
  const payload = decodeJwtPayload(data.access_token)
  const stored = readStoredUser()

  return {
    accessToken: data.access_token,
    user: {
      userId: String(payload?.user_id ?? stored?.userId ?? ''),
      name: data.user.name,
      ra: stored?.ra ?? '',
      email: stored?.email ?? '',
      role: data.user.role || String(payload?.role ?? stored?.role ?? ''),
      confirmUser: stored?.confirmUser ?? false
    },
    message: data.message ?? ''
  }
}

/** Persiste access + user no storage local (refresh fica no cookie HttpOnly). */
export function persistSession(session: AuthSession) {
  localStorage.setItem('accessToken', session.accessToken)
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(session.user))
  if (session.user.userId) {
    localStorage.setItem('user_id', session.user.userId)
  }
  // Sinaliza pra useUserQuery re-hidratar (evita cache null pós-login)
  window.dispatchEvent(new Event('auth-session-changed'))
}

export function clearSession() {
  localStorage.removeItem('accessToken')
  localStorage.removeItem(USER_STORAGE_KEY)
  localStorage.removeItem('user_id')
  window.dispatchEvent(new Event('auth-session-changed'))
}

export function readStoredUser(): User | null {
  const raw = localStorage.getItem(USER_STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as User
  } catch {
    return null
  }
}

export const UserService = {
  /** Troca id_token Microsoft por access da API; Set-Cookie refresh no browser. */
  login: async (idToken: string): Promise<AuthSession> => {
    const response = await api.post<AuthTokensResponse>(
      'login',
      { id_token: idToken },
      { withCredentials: true }
    )
    const session = mapAuthResponse(response.data)
    persistSession(session)
    return session
  },

  /** Renova access com o cookie refresh_token (mesmo body do /login). */
  refresh: async (): Promise<AuthSession> => {
    const response = await api.post<AuthTokensResponse>(
      'refresh',
      {},
      { withCredentials: true }
    )
    const session = mapAuthResponse(response.data)
    persistSession(session)
    return session
  }
}
