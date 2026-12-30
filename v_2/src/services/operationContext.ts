import type { Attachment, Database, User } from '../types'

/** Piezas comunes de las operaciones; ver services/operations.ts. */

export interface QuoteLineInput {
  sku: string
  name: string
  price: number
  qty: number
}

export interface OperationInput {
  /** Registro que se crea o cambia. Al crearlo lo propone la pantalla, para no registrarlo dos veces. */
  id: string
  /** Versión que se estaba editando; el servidor rechaza el cambio si otra persona guardó después. */
  rev?: number
  /** Valores tal como se escriben en el formulario. */
  values: Record<string, string>
  lines?: QuoteLineInput[]
  files?: Attachment[]
  /** Lista de productos que se importa y filas elegidas (ver `importKey`). */
  text?: string
  picked?: string[]
}

export interface Context {
  db: Database
  user: User
  op: OperationInput
  /** Texto de un campo, sin espacios sobrantes; vacío si no se envió. */
  get: (key: string) => string
  /** Importe con dos decimales; no numérico si el texto no es un número. */
  amount: (key: string) => number
}
/** Modifica los datos y devuelve el motivo si no se puede; en ese caso los cambios se descartan. */
export type Handler = (context: Context) => string

export const INVALID = 'Hay un dato no válido en el formulario. Revísalo e inténtalo de nuevo.'
export const REPEATED = 'Este registro ya se guardó. Búscalo en la lista antes de crearlo de nuevo.'
export const MISSING = 'Este registro ya no existe.'

export const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
export const isOptionalDate = (value: string) => !value || isDate(value)
export const isNewId = (id: string, prefix: string) => new RegExp(`^${prefix}-[A-Z0-9-]{3,40}$`).test(id)

/** Motivo por el que no se puede crear o cambiar el registro, según lo que se pidió. */
export function recordError({ get, op }: Context, exists: boolean, prefix: string): string {
  if (get('create')) return exists ? REPEATED : isNewId(op.id, prefix) ? '' : INVALID
  return exists ? '' : MISSING
}
