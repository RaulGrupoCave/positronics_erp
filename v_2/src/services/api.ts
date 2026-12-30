import type { User } from '../types'
import type { Operation } from './operations'
import type { SharedData } from './sharedData'

/** Comunicación con el servidor de la aplicación. La sesión viaja en una cookie que el código no puede leer. */

export interface SessionInfo {
  user: User | null
  /** Entró con una contraseña temporal: debe cambiarla antes de continuar. */
  mustChangePassword?: boolean
  users?: User[]
  /** Todavía no existe ningún usuario: se puede crear la primera cuenta. */
  setup?: boolean
  /** El código de activación ya está configurado en Netlify. */
  setupReady?: boolean
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string }

/** El servidor no respondió o no existe, como al abrir la aplicación en el equipo con `pnpm dev`. */
export const NO_SERVER = 0
const UNREACHABLE = 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'

async function request<T>(path: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      method: body === undefined ? 'GET' : 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!response.headers.get('content-type')?.includes('application/json'))
      return { ok: false, status: NO_SERVER, error: UNREACHABLE }
    const data: unknown = await response.json()
    if (response.ok) return { ok: true, data: data as T }
    const message = data && typeof data === 'object' && 'error' in data ? String(data.error) : UNREACHABLE
    return { ok: false, status: response.status, error: message }
  } catch {
    return { ok: false, status: NO_SERVER, error: UNREACHABLE }
  }
}

export const fetchSession = () => request<SessionInfo>('/api/session')

export const login = (nationalId: string, password: string) =>
  request<{ ok: true }>('/api/login', { nationalId, password })

export const logout = () => request<{ ok: true }>('/api/logout', {})

export interface FirstAccount {
  code: string
  nationalId: string
  name: string
  email: string
  password: string
}
export const createFirstAccount = (account: FirstAccount) => request<{ ok: true }>('/api/setup', account)

export const changePassword = (current: string, next: string) =>
  request<{ ok: true }>('/api/password', { current, next })

/** Crea o modifica un usuario. `password` es la contraseña temporal; vacía para no cambiarla. */
export const saveRemoteUser = (user: User, password: string) =>
  request<{ user: User; users: User[] }>('/api/users', { user, password })

/** Respuesta con los datos compartidos; `changed` es falso si el navegador ya tiene la última versión. */
export type SharedResponse = { changed: false } | { changed: true; revision: string; data: SharedData }

export const fetchShared = (revision: string) =>
  request<SharedResponse>(`/api/data?revision=${encodeURIComponent(revision)}`)

/** Pide al servidor un cambio en ventas, clientes o convenios. Devuelve los datos ya actualizados. */
export const sendOperation = (operation: Operation) => request<SharedResponse>('/api/data', operation)
