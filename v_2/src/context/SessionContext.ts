import { createContext, useContext } from 'react'
import type { User } from '../types'

/** Pantallas previas a la aplicación. */
export type AccessStep = 'loading' | 'offline' | 'setup' | 'login' | 'password'

export interface SessionValue {
  /**
   * Sin servidor (solo al desarrollar en el equipo): se usa el selector «Ver como… (demo)»
   * con usuarios de ejemplo. Publicada, la aplicación siempre exige cuenta.
   */
  demo: boolean
  /** Persona que ingresó; nulo en la demostración. */
  account: User | null
  /** Usuarios de la plataforma según el servidor; vacío en la demostración. */
  users: User[]
  setUsers: (users: User[]) => void
  /** Vuelve a consultar la sesión: tras ingresar, cambiar la contraseña o si el servidor la da por terminada. */
  refresh: () => Promise<void>
  signOut: () => Promise<void>
}

export const SessionContext = createContext<SessionValue | null>(null)

export function useSession(): SessionValue {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession debe usarse dentro de SessionProvider')
  return value
}
