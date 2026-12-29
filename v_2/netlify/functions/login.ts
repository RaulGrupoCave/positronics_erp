import type { Config } from '@netlify/functions'
import { audit, LOCK_MINUTES, MAX_FAILED, startSession } from '../lib/auth.ts'
import { db } from '../lib/db.ts'
import { handle, HttpError, json, readBody, text } from '../lib/http.ts'
import { verifyPassword } from '../lib/passwords.ts'

interface LoginRow {
  id: string
  active: boolean
  password_hash: string | null
  locked: boolean
}

/** Ingreso con cédula y contraseña. El mensaje de error no dice cuál de las dos falló. */
export default handle(async (req) => {
  const body = await readBody(req)
  const nationalId = text(body.nationalId, 20).trim()
  const password = text(body.password, 500)
  const sql = db()

  const [row] = await sql<LoginRow[]>`
    select id, active, password_hash, coalesce(locked_until > now(), false) as locked
    from users where national_id = ${nationalId}
  `
  if (row?.locked)
    throw new HttpError(429, `Demasiados intentos fallidos. Espera ${LOCK_MINUTES} minutos e inténtalo de nuevo.`)

  // Se comprueba siempre, exista o no la cédula, para que la respuesta tarde lo mismo.
  const valid = await verifyPassword(password, row?.password_hash ?? null)
  if (!row || !valid || !row.active) {
    if (row && !valid) {
      await sql`
        update users set
          failed_logins = case when failed_logins + 1 >= ${MAX_FAILED} then 0 else failed_logins + 1 end,
          locked_until = case when failed_logins + 1 >= ${MAX_FAILED}
            then now() + make_interval(mins => ${LOCK_MINUTES}) else locked_until end
        where id = ${row.id}
      `
      await audit(row.id, 'login-failed', row.id)
    }
    throw new HttpError(401, 'La cédula o la contraseña no son correctas.')
  }

  await sql`update users set failed_logins = 0, locked_until = null where id = ${row.id}`
  await audit(row.id, 'login', row.id)
  return json({ ok: true }, 200, { 'set-cookie': await startSession(row.id) })
})

export const config: Config = { path: '/api/login', method: 'POST' }
