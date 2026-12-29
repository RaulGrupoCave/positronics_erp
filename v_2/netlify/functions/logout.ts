import type { Config } from '@netlify/functions'
import { audit, clearCookie, currentAccount, endSession } from '../lib/auth.ts'
import { handle, json, readBody } from '../lib/http.ts'

/** Cierra la sesión de este navegador. */
export default handle(async (req) => {
  await readBody(req)
  const account = await currentAccount(req)
  await endSession(req)
  if (account) await audit(account.id, 'logout', account.id)
  return json({ ok: true }, 200, { 'set-cookie': clearCookie() })
})

export const config: Config = { path: '/api/logout', method: 'POST' }
