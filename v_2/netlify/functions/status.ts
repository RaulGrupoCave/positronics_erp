import type { Config } from '@netlify/functions'
import { db } from '../lib/db.ts'

/**
 * Comprueba que el servidor llega a la base de datos y que las tablas existen.
 * No devuelve datos: solo si está lista y cuántas tablas del sistema encuentra.
 */
export default async () => {
  try {
    const [row] = await db()<{ tables: number }[]>`
      select count(*)::int as tables
      from information_schema.tables
      where table_schema = 'public' and table_name in ('users', 'sessions', 'audit_log')
    `
    return Response.json({ ok: row.tables === 3, tables: row.tables })
  } catch {
    // El detalle del error no se envía al navegador: podría revelar datos de la conexión.
    return Response.json({ ok: false, tables: 0 }, { status: 503 })
  }
}

export const config: Config = {
  path: '/api/status',
  method: 'GET',
}
