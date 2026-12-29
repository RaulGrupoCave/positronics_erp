import type { Config } from '@netlify/functions'
import { passwordError } from '../../src/utils/credentials.ts'
import { audit, endUserSessions, requireAccount, startSession } from '../lib/auth.ts'
import { db } from '../lib/db.ts'
import { handle, HttpError, json, readBody, text } from '../lib/http.ts'
import { hashPassword, verifyPassword } from '../lib/passwords.ts'

/** La persona cambia su propia contraseña. Es obligatorio cuando entró con una temporal. */
export default handle(async (req) => {
  const body = await readBody(req)
  const account = await requireAccount(req, true)
  const current = text(body.current, 500)
  const next = text(body.next, 500)
  const sql = db()

  const [row] = await sql<{ password_hash: string | null }[]>`
    select password_hash from users where id = ${account.id}
  `
  if (!(await verifyPassword(current, row?.password_hash ?? null)))
    throw new HttpError(400, 'La contraseña actual no es correcta.')
  if (next === current) throw new HttpError(400, 'La contraseña nueva debe ser distinta de la actual.')
  const problem = passwordError(next, account.nationalId)
  if (problem) throw new HttpError(400, problem)

  await sql`
    update users set password_hash = ${await hashPassword(next)}, must_change_password = false, updated_at = now()
    where id = ${account.id}
  `
  // Cierra las sesiones abiertas en otros equipos y abre una nueva en este.
  await endUserSessions(account.id)
  await audit(account.id, 'password-changed', account.id)
  return json({ ok: true }, 200, { 'set-cookie': await startSession(account.id) })
})

export const config: Config = { path: '/api/password', method: 'POST' }
