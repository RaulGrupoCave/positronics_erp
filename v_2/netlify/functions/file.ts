import type { Config } from '@netlify/functions'
import { canSeeDoc, canSeeSale } from '../../src/services/permissions.ts'
import { requireAccount } from '../lib/auth.ts'
import { handle, HttpError } from '../lib/http.ts'
import { readFile } from '../lib/shared.ts'

/** Descarga de facturas, guías y demás archivos de una venta. */
export default handle(async (req) => {
  const account = await requireAccount(req)
  const id = new URL(req.url).searchParams.get('id') ?? ''
  const file = await readFile(
    id,
    (sale) => canSeeSale(account, sale) && sale.docs.some((doc) => doc.file === id && canSeeDoc(account, doc)),
  )
  if (!file) throw new HttpError(404, 'El archivo no existe o tu rol no puede verlo.')
  return new Response(file.content, {
    headers: {
      // Siempre como descarga: un archivo subido por alguien nunca se ejecuta dentro de la aplicación.
      'content-type': 'application/octet-stream',
      'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      'x-content-type-options': 'nosniff',
      'cache-control': 'private, no-store',
    },
  })
})

export const config: Config = { path: '/api/file', method: 'GET' }
