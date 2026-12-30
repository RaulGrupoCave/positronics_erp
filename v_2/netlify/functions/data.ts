import type { Config } from '@netlify/functions'
import { parseOperation } from '../../src/services/operations.ts'
import { requireAccount } from '../lib/auth.ts'
import { handle, HttpError, json, readBody } from '../lib/http.ts'
import { readShared, runOperation } from '../lib/shared.ts'

/** Con archivos adjuntos. Netlify no admite peticiones de más de 6 MB. */
const MAX_OPERATION = 5_500_000

/**
 * Todos los datos de la aplicación: ventas, clientes, requerimientos, catálogo, Marketing y configuración.
 * GET entrega lo que el usuario puede ver; POST aplica un cambio y devuelve el resultado.
 */
export default handle(async (req) => {
  if (req.method === 'GET') {
    const account = await requireAccount(req)
    const revision = new URL(req.url).searchParams.get('revision') ?? ''
    return json(await readShared(account, revision))
  }
  const body = await readBody(req, MAX_OPERATION)
  const account = await requireAccount(req)
  const operation = parseOperation(body)
  if (!operation) throw new HttpError(400, 'La petición no es válida. Recarga la página e inténtalo de nuevo.')
  return json(await runOperation(account, operation))
})

export const config: Config = { path: '/api/data', method: ['GET', 'POST'] }
