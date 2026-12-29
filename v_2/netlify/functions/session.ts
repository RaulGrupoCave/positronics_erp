import type { Config } from '@netlify/functions'
import process from 'node:process'
import { currentAccount, listUsers } from '../lib/auth.ts'
import { db } from '../lib/db.ts'
import { handle, json } from '../lib/http.ts'

/**
 * Estado de acceso: quién tiene la sesión abierta y, si aún no existe ningún usuario,
 * si se puede crear la primera cuenta.
 */
export default handle(async (req) => {
  const account = await currentAccount(req)
  if (account) {
    const { mustChangePassword, ...user } = account
    // Con contraseña temporal no se entrega nada más hasta que la persona la cambie.
    return json({ user, mustChangePassword, users: mustChangePassword ? [] : await listUsers(user) })
  }
  const [{ total }] = await db()<{ total: number }[]>`select count(*)::int as total from users`
  return json({ user: null, setup: total === 0, setupReady: Boolean(process.env.SETUP_CODE) })
})

export const config: Config = { path: '/api/session', method: 'GET' }
