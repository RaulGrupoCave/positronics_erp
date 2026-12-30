/** Respuestas y lectura de peticiones comunes a todas las funciones del servidor. */

const MAX_BODY = 20_000

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  })

/** Rechaza peticiones enviadas desde otra página: solo la propia aplicación puede cambiar datos. */
function checkOrigin(req: Request) {
  const origin = req.headers.get('origin')
  const site = req.headers.get('sec-fetch-site')
  if (origin ? origin !== new URL(req.url).origin : site !== null && site !== 'same-origin')
    throw new HttpError(403, 'Petición no permitida.')
}

export async function readBody(req: Request, maxLength = MAX_BODY): Promise<Record<string, unknown>> {
  checkOrigin(req)
  if (!req.headers.get('content-type')?.includes('application/json')) throw new HttpError(415, 'Formato no admitido.')
  const text = await req.text()
  if (text.length > maxLength) throw new HttpError(413, 'La petición es demasiado grande.')
  try {
    const body: unknown = JSON.parse(text)
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>
  } catch {
    // Se informa abajo.
  }
  throw new HttpError(400, 'La petición no se pudo leer.')
}

export const text = (value: unknown, max = 200): string => (typeof value === 'string' ? value.slice(0, max) : '')

/** Convierte cualquier fallo en una respuesta clara, sin revelar detalles internos. */
export function handle(run: (req: Request) => Promise<Response>) {
  return async (req: Request): Promise<Response> => {
    try {
      return await run(req)
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status)
      console.error('Error del servidor:', error instanceof Error ? error.name : 'desconocido')
      return json({ error: 'El servidor no pudo completar la operación. Inténtalo de nuevo.' }, 500)
    }
  }
}
