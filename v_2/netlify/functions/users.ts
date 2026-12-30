import type { Config } from '@netlify/functions'
import { randomBytes } from 'node:crypto'
import { userError } from '../../src/services/users.ts'
import type { User } from '../../src/types/index.ts'
import { passwordError } from '../../src/utils/credentials.ts'
import { allUsers, audit, endUserSessions, isCoordinator, listUsers, requireAccount } from '../lib/auth.ts'
import { db } from '../lib/db.ts'
import { handle, HttpError, json, readBody, text } from '../lib/http.ts'
import { hashPassword } from '../lib/passwords.ts'
import { lockWrites, renameOwner } from '../lib/shared.ts'

const UNIQUE_VIOLATION = '23505'

/**
 * Usuarios de la plataforma. Cualquiera con sesión puede leer la lista (sin cédulas);
 * solo Coordinación General crea cuentas, las modifica o les pone una contraseña temporal.
 */
export default handle(async (req) => {
  if (req.method === 'GET') return json({ users: await listUsers(await requireAccount(req)) })

  const body = await readBody(req)
  const account = await requireAccount(req)
  if (!isCoordinator(account))
    throw new HttpError(403, 'Tu rol no permite esta acción. Corresponde a Coordinación General.')

  const input = (body.user && typeof body.user === 'object' ? body.user : {}) as Record<string, unknown>
  const users = await allUsers()
  const id = text(input.id, 40)
  const before = users.find((u) => u.id === id)
  if (id && !before) throw new HttpError(404, 'El usuario ya no existe.')

  const next: User = {
    id: before?.id ?? `USR-${randomBytes(6).toString('hex')}`,
    nationalId: text(input.nationalId, 20).trim(),
    name: text(input.name, 80).trim().replace(/\s+/g, ' '),
    email: text(input.email, 120).trim(),
    department: text(input.department, 60),
    role: text(input.role, 60),
    position: text(input.position, 80).trim(),
    active: input.active !== false,
  }
  // La contraseña temporal la escribe Coordinación; la persona debe cambiarla al entrar.
  const password = text(body.password, 500)
  if (!before && !password) throw new HttpError(400, 'Escribe una contraseña temporal para la cuenta nueva.')
  if (password && before?.id === account.id)
    throw new HttpError(400, 'Para tu propia contraseña usa «Cambiar contraseña».')
  const problem = userError(users, next) || (password && passwordError(password, next.nationalId))
  if (problem) throw new HttpError(400, problem)

  const hash = password ? await hashPassword(password) : null
  const sql = db()
  try {
    if (before)
      await sql.begin(async (tx) => {
        await lockWrites(tx)
        await tx`
          update users set
            national_id = ${next.nationalId}, name = ${next.name}, email = ${next.email},
            department = ${next.department}, role = ${next.role}, position = ${next.position},
            active = ${next.active}, updated_at = now(),
            password_hash = coalesce(${hash}, password_hash),
            must_change_password = must_change_password or ${hash !== null},
            failed_logins = case when ${hash !== null} then 0 else failed_logins end,
            locked_until = case when ${hash !== null} then null else locked_until end
          where id = ${next.id}
        `
        if (before.name !== next.name) await renameOwner(tx, before.name, next.name, account.id)
      })
    else
      await sql`
        insert into users
          (id, national_id, name, email, department, role, position, active, password_hash, must_change_password)
        values (${next.id}, ${next.nationalId}, ${next.name}, ${next.email}, ${next.department}, ${next.role},
          ${next.position}, ${next.active}, ${hash}, true)
      `
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === UNIQUE_VIOLATION)
      throw new HttpError(409, 'Ya existe un usuario con esa cédula, ese nombre o ese correo.')
    throw error
  }

  // Quien queda inactivo o recibe una contraseña nueva pierde las sesiones que tuviera abiertas.
  if (!next.active || hash) await endUserSessions(next.id)
  await audit(account.id, before ? 'user-updated' : 'user-created', next.id, {
    role: next.role,
    active: String(next.active),
    password: hash ? 'temporal' : 'sin cambios',
  })
  return json({ user: next, users: await listUsers(account) })
})

export const config: Config = { path: '/api/users', method: ['GET', 'POST'] }
