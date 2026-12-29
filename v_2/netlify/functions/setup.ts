import type { Config } from '@netlify/functions'
import { randomBytes } from 'node:crypto'
import process from 'node:process'
import { ROLE, roleAreas } from '../../src/data/users.ts'
import { userError } from '../../src/services/users.ts'
import type { User } from '../../src/types/index.ts'
import { passwordError } from '../../src/utils/credentials.ts'
import { audit, LOCK_MINUTES, MAX_FAILED, startSession } from '../lib/auth.ts'
import { db } from '../lib/db.ts'
import { handle, HttpError, json, readBody, text } from '../lib/http.ts'
import { hashPassword, sameSecret } from '../lib/passwords.ts'

const MIN_CODE = 16

/**
 * Crea la primera cuenta, con el rol Coordinación General. Solo funciona mientras no exista
 * ningún usuario y exige el código de un solo uso que Raul guarda en Netlify (SETUP_CODE).
 */
export default handle(async (req) => {
  const body = await readBody(req)
  const sql = db()
  const expected = process.env.SETUP_CODE ?? ''
  if (expected.length < MIN_CODE)
    throw new HttpError(503, 'Falta configurar el código de activación en Netlify. Avisa a Raul.')

  const [{ failed }] = await sql<{ failed: number }[]>`
    select count(*)::int as failed from audit_log
    where action = 'setup-failed' and at > now() - make_interval(mins => ${LOCK_MINUTES})
  `
  if (failed >= MAX_FAILED) throw new HttpError(429, `Demasiados intentos. Espera ${LOCK_MINUTES} minutos.`)

  if (!sameSecret(text(body.code, 500), expected)) {
    await audit(null, 'setup-failed')
    throw new HttpError(403, 'El código de activación no es correcto.')
  }

  const user: User = {
    id: `USR-${randomBytes(6).toString('hex')}`,
    nationalId: text(body.nationalId, 20).trim(),
    name: text(body.name, 80).trim().replace(/\s+/g, ' '),
    email: text(body.email, 120).trim(),
    department: roleAreas[ROLE.coordinator],
    role: ROLE.coordinator,
    position: ROLE.coordinator,
    active: true,
  }
  const password = text(body.password, 500)
  const problem = userError([], user) || passwordError(password, user.nationalId)
  if (problem) throw new HttpError(400, problem)
  const hash = await hashPassword(password)

  const created = await sql.begin(async (tx) => {
    // Bloquea la tabla: dos personas a la vez no pueden crear, cada una, «la primera cuenta».
    await tx`lock table users in exclusive mode`
    const [{ total }] = await tx<{ total: number }[]>`select count(*)::int as total from users`
    if (total > 0) return false
    await tx`
      insert into users (id, national_id, name, email, department, role, position, password_hash)
      values (${user.id}, ${user.nationalId}, ${user.name}, ${user.email}, ${user.department}, ${user.role},
        ${user.position}, ${hash})
    `
    return true
  })
  if (!created) throw new HttpError(409, 'La primera cuenta ya fue creada. Ingresa con tu cédula y contraseña.')

  await audit(user.id, 'setup', user.id)
  return json({ ok: true }, 200, { 'set-cookie': await startSession(user.id) })
})

export const config: Config = { path: '/api/setup', method: 'POST' }
