import { ROLE } from '../../src/data/users.ts'
import type { User } from '../../src/types/index.ts'
import { db } from './db.ts'
import { HttpError } from './http.ts'
import { newToken, tokenHash } from './passwords.ts'

/** `__Host-` obliga al navegador a enviarla solo por conexión segura y solo a esta aplicación. */
const COOKIE = '__Host-posi_session'
const SESSION_HOURS = 12
const SEEN_EVERY_MINUTES = 5

export const MAX_FAILED = 5
export const LOCK_MINUTES = 15

/** Usuario con sesión abierta. La contraseña nunca sale de la base de datos. */
export interface Account extends User {
  mustChangePassword: boolean
}

export interface UserRow {
  id: string
  national_id: string
  name: string
  email: string
  department: string
  role: string
  position: string
  active: boolean
}

export const toUser = (row: UserRow): User => ({
  id: row.id,
  nationalId: row.national_id,
  name: row.name,
  email: row.email,
  department: row.department,
  role: row.role,
  position: row.position,
  active: row.active,
})

const USER_COLUMNS = ['id', 'national_id', 'name', 'email', 'department', 'role', 'position', 'active'] as const

const cookie = (value: string, seconds: number) =>
  `${COOKIE}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict`

export const clearCookie = () => cookie('', 0)

function readToken(req: Request): string {
  const header = req.headers.get('cookie') ?? ''
  const found = header.split(';').find((part) => part.trim().startsWith(`${COOKIE}=`))
  return found ? found.trim().slice(COOKIE.length + 1) : ''
}

/** Abre una sesión y devuelve la cookie que la identifica. En la base solo queda su huella. */
export async function startSession(userId: string): Promise<string> {
  const sql = db()
  const token = newToken()
  await sql`delete from sessions where user_id = ${userId} and expires_at < now()`
  await sql`
    insert into sessions (token_hash, user_id, expires_at)
    values (${tokenHash(token)}, ${userId}, now() + make_interval(hours => ${SESSION_HOURS}))
  `
  return cookie(token, SESSION_HOURS * 3600)
}

export async function endSession(req: Request) {
  const token = readToken(req)
  if (token) await db()`delete from sessions where token_hash = ${tokenHash(token)}`
}

/** Cierra las sesiones de un usuario: al cambiar su contraseña o desactivarlo. */
export const endUserSessions = (userId: string) => db()`delete from sessions where user_id = ${userId}`

export async function currentAccount(req: Request): Promise<Account | null> {
  const token = readToken(req)
  if (!token) return null
  const sql = db()
  const hash = tokenHash(token)
  const [row] = await sql<(UserRow & { must_change_password: boolean; stale: boolean })[]>`
    select ${sql(USER_COLUMNS.map((column) => `u.${column}`))}, u.must_change_password,
      s.last_seen_at < now() - make_interval(mins => ${SEEN_EVERY_MINUTES}) as stale
    from sessions s
    join users u on u.id = s.user_id
    where s.token_hash = ${hash} and s.expires_at > now() and u.active
  `
  if (!row) return null
  if (row.stale) await sql`update sessions set last_seen_at = now() where token_hash = ${hash}`
  return { ...toUser(row), mustChangePassword: row.must_change_password }
}

/** Exige una sesión abierta y, salvo que se indique, que la contraseña temporal ya esté cambiada. */
export async function requireAccount(req: Request, allowTemporaryPassword = false): Promise<Account> {
  const account = await currentAccount(req)
  if (!account) throw new HttpError(401, 'Tu sesión terminó. Vuelve a ingresar.')
  if (account.mustChangePassword && !allowTemporaryPassword)
    throw new HttpError(403, 'Cambia tu contraseña temporal para continuar.')
  return account
}

export const isCoordinator = (user: User) => user.role === ROLE.coordinator

/**
 * Lista de usuarios para la aplicación. La cédula solo se envía a Coordinación General,
 * que es quien administra las cuentas; los demás reciben el resto de la ficha.
 */
export async function listUsers(viewer: User): Promise<User[]> {
  const sql = db()
  const rows = await sql<UserRow[]>`select ${sql(USER_COLUMNS)} from users order by name`
  return rows.map((row) => ({ ...toUser(row), nationalId: isCoordinator(viewer) ? row.national_id : '' }))
}

export async function allUsers(): Promise<User[]> {
  const sql = db()
  const rows = await sql<UserRow[]>`select ${sql(USER_COLUMNS)} from users`
  return rows.map(toUser)
}

/** Deja constancia de quién hizo qué. Nunca se registran contraseñas ni códigos. */
export async function audit(userId: string | null, action: string, entityId = '', detail: Record<string, string> = {}) {
  const sql = db()
  await sql`
    insert into audit_log (user_id, action, entity, entity_id, detail)
    values (${userId}, ${action}, 'user', ${entityId}, ${sql.json(detail)})
  `
}
