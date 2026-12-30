import { useState } from 'react'
import type { Operation } from '../services/operations'
import { useErp } from './ErpContext'

/**
 * Envío de un formulario que cambia ventas, clientes o convenios: motivo del error y si está guardando.
 * `onProblem` recibe también el motivo, para los formularios que no lo muestran.
 */
export function useOperation(onProblem?: (problem: string) => void) {
  const { run } = useErp()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  /** Devuelve verdadero si se guardó; si no, deja el motivo en `error`. */
  const submit = async (operation: Operation, message: string): Promise<boolean> => {
    setBusy(true)
    const problem = await run(operation, message)
    setBusy(false)
    setError(problem)
    if (problem) onProblem?.(problem)
    return !problem
  }

  return { error, setError, busy, submit }
}
