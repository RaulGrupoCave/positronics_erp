import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchShared, sendOperation, type ApiResult, type SharedResponse } from '../services/api'
import type { Operation } from '../services/operations'
import { emptyShared } from '../services/sharedData'

const REFRESH_MS = 60_000
const UNAUTHORIZED = 401

/** Estado de los datos compartidos; `local` en la demostración, donde no hay servidor. */
export type SyncState = 'local' | 'loading' | 'ready' | 'failed'

/**
 * Ventas, clientes y convenios del servidor. Se consultan al abrir, cada minuto, al volver a la ventana
 * y después de cada cambio. No se guardan en el navegador.
 */
export function useSharedData(enabled: boolean, onExpired: () => void) {
  const [data, setData] = useState(emptyShared)
  const [sync, setSync] = useState<SyncState>(enabled ? 'loading' : 'local')
  const revision = useRef('')
  // Descarta las respuestas anteriores a la última petición o cambio, para no mostrar datos viejos.
  const turn = useRef(0)
  const sending = useRef(false)

  const accept = useCallback(
    (result: ApiResult<SharedResponse>) => {
      if (!result.ok) {
        if (result.status === UNAUTHORIZED) onExpired()
        return false
      }
      if (result.data.changed) {
        revision.current = result.data.revision
        setData(result.data.data)
      }
      setSync('ready')
      return true
    },
    [onExpired],
  )

  const refresh = useCallback(async () => {
    if (!enabled || sending.current) return
    const mine = ++turn.current
    const result = await fetchShared(revision.current)
    if (mine === turn.current && !accept(result)) setSync('failed')
  }, [enabled, accept])

  useEffect(() => {
    if (!enabled) return
    const refreshVisible = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    const first = window.setTimeout(refresh)
    const timer = window.setInterval(refreshVisible, REFRESH_MS)
    document.addEventListener('visibilitychange', refreshVisible)
    window.addEventListener('focus', refreshVisible)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshVisible)
      window.removeEventListener('focus', refreshVisible)
    }
  }, [enabled, refresh])

  /** Envía un cambio. Devuelve el motivo si no se guardó; vacío si se guardó. */
  const send = useCallback(
    async (operation: Operation): Promise<string> => {
      if (sending.current) return 'Espera a que termine de guardarse el cambio anterior.'
      sending.current = true
      turn.current++
      const result = await sendOperation(operation)
      sending.current = false
      if (accept(result)) return ''
      // El motivo puede ser un cambio de otra persona: se muestran los datos actuales.
      void refresh()
      return result.ok ? '' : result.error
    },
    [accept, refresh],
  )

  return { data, sync, refresh, send }
}
