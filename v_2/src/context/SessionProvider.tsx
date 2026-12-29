import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { AccessScreen } from '../components/access/AccessScreen'
import { fetchSession, logout, NO_SERVER, type ApiResult, type SessionInfo } from '../services/api'
import { loadTheme } from '../services/storage'
import type { User } from '../types'
import { SessionContext, type AccessStep, type SessionValue } from './SessionContext'

type State =
  | { step: AccessStep; info: SessionInfo | null }
  | { step: 'ready'; demo: boolean; account: User | null; users: User[] }

function toState(result: ApiResult<SessionInfo>): State {
  if (!result.ok) {
    // Solo al desarrollar en el equipo, donde no hay servidor, se abre la demostración.
    const demo = import.meta.env.DEV && result.status === NO_SERVER
    return demo ? { step: 'ready', demo: true, account: null, users: [] } : { step: 'offline', info: null }
  }
  const info = result.data
  if (!info.user) return { step: info.setup ? 'setup' : 'login', info }
  if (info.mustChangePassword) return { step: 'password', info }
  return { step: 'ready', demo: false, account: info.user, users: info.users ?? [] }
}

/** Decide qué se muestra: el ingreso, la primera cuenta, el cambio de contraseña o la aplicación. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ step: 'loading', info: null })

  const refresh = useCallback(async () => setState(toState(await fetchSession())), [])

  useEffect(() => {
    document.documentElement.dataset.theme = loadTheme()
    let current = true
    void fetchSession().then((result) => {
      if (current) setState(toState(result))
    })
    return () => {
      current = false
    }
  }, [])

  const signOut = useCallback(async () => {
    await logout()
    await refresh()
  }, [refresh])

  if (state.step !== 'ready')
    return <AccessScreen step={state.step} info={state.info} refresh={refresh} signOut={signOut} />

  const value: SessionValue = {
    demo: state.demo,
    account: state.account,
    users: state.users,
    setUsers: (users) => setState({ ...state, users }),
    refresh,
    signOut,
  }
  // La clave reinicia la aplicación si entra otra persona en el mismo navegador.
  return (
    <SessionContext key={state.account?.id ?? 'demo'} value={value}>
      {children}
    </SessionContext>
  )
}
