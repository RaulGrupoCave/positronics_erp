import { useEffect, useState } from 'react'
import { fetchPriceList } from '../services/priceList'
import { loadPriceList, savePriceList } from '../services/storage'

const REFRESH_MS = 5 * 60 * 1000

/** Lista de precios de la hoja: muestra la última guardada y la actualiza al abrir y cada 5 minutos. */
export function usePriceList() {
  const [list, setList] = useState(loadPriceList)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  // Cada lectura programa la siguiente; adelantarla cancela la que esté en curso.
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const request = new AbortController()
    const finish = (error: boolean) => {
      if (request.signal.aborted) return
      setFailed(error)
      setLoading(false)
    }
    fetchPriceList(request.signal)
      .then((next) => {
        if (request.signal.aborted) return
        savePriceList(next)
        setList(next)
        finish(false)
      })
      .catch(() => finish(true))
    const timer = window.setTimeout(() => setAttempt((n) => n + 1), REFRESH_MS)
    return () => {
      window.clearTimeout(timer)
      request.abort()
    }
  }, [attempt])

  const refresh = () => {
    setLoading(true)
    setAttempt((n) => n + 1)
  }

  return { list, loading, failed, refresh }
}
