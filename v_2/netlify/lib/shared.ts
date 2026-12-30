import { createHash, randomBytes } from 'node:crypto'
import process from 'node:process'
import type postgres from 'postgres'
import { signChanges } from '../../src/services/audit.ts'
import { applyOperation, type Operation } from '../../src/services/operations.ts'
import type { SharedResponse } from '../../src/services/api.ts'
import { emptyData, sharedDataFor } from '../../src/services/sharedData.ts'
import type { Database, Sale, Settings, User } from '../../src/types/index.ts'
import { iso } from '../../src/utils/dates.ts'
import { toUser, type UserRow } from './auth.ts'
import { db } from './db.ts'
import { HttpError } from './http.ts'

// El servidor trabaja en hora universal: sin esto, desde las 19:00 las fechas serían las del día siguiente.
process.env.TZ = 'America/Guayaquil'

type Tx = postgres.TransactionSql
interface Item {
  id: string
}

/**
 * Tablas en las que cada fila es una ficha, la columna que guarda su orden de registro y si la lista
 * empieza por la más nueva.
 */
const TABLES = [
  { key: 'sales', table: 'sales', order: 'created_at', newestFirst: true },
  { key: 'customers', table: 'customers', order: 'created_at', newestFirst: true },
  { key: 'agreements', table: 'agreements', order: 'created_at', newestFirst: true },
  { key: 'requests', table: 'requests', order: 'seq', newestFirst: true },
  { key: 'posts', table: 'posts', order: 'seq', newestFirst: true },
  { key: 'campaigns', table: 'campaigns', order: 'seq', newestFirst: false },
  { key: 'products', table: 'products', order: 'seq', newestFirst: false },
  { key: 'suppliers', table: 'suppliers', order: 'seq', newestFirst: false },
  { key: 'alerts', table: 'alerts', order: 'seq', newestFirst: true },
  { key: 'batches', table: 'batches', order: 'seq', newestFirst: true },
  { key: 'providerRequests', table: 'provider_requests', order: 'seq', newestFirst: true },
] as const
type Table = (typeof TABLES)[number]
type Key = Table['key'] | 'settings'

/** La configuración es una sola fila, sin identificador propio. */
const SETTINGS_ID = 'settings'

const CONFLICT = 'Otra persona guardó cambios mientras editabas. Cierra este panel, revisa los datos actuales y repite tu cambio.'

/** Turno único para escribir: evita que dos personas usen a la vez el mismo cupo o la misma referencia de cobro. */
export const lockWrites = (tx: Tx) => tx`select pg_advisory_xact_lock(820261230)`

interface Loaded {
  database: Database
  /** Versión guardada de cada registro, por tabla e identificador. */
  versions: Record<Key, Map<string, number>>
}

async function readTable(tx: Tx, { table, order, newestFirst }: Table) {
  const direction = newestFirst ? tx`desc` : tx`asc`
  return tx<{ id: string; data: Item; version: number }[]>`
    select id, data, version from ${tx(table)} order by ${tx(order)} ${direction}, id ${direction}
  `
}

async function load(tx: Tx): Promise<Loaded> {
  const [users, [settings], ...tables] = await Promise.all([
    tx<UserRow[]>`select id, national_id, name, email, department, role, position, active from users order by name`,
    tx<{ data: Settings; version: number }[]>`select data, version from settings`,
    ...TABLES.map((table) => readTable(tx, table)),
  ])
  const lists = Object.fromEntries(TABLES.map(({ key }, i) => [key, tables[i].map((row) => row.data)]))
  const versions = Object.fromEntries(
    TABLES.map(({ key }, i) => [key, new Map(tables[i].map((row) => [row.id, row.version]))]),
  )
  return {
    database: { ...emptyData(), ...lists, settings: settings.data, users: users.map(toUser) },
    versions: { ...versions, settings: new Map([[SETTINGS_ID, settings.version]]) } as Loaded['versions'],
  }
}

/** Huella de lo que recibe el usuario: cambia al guardar algo, al empezar el día o si cambia su ficha. */
const revisionOf = (user: User, total: number) =>
  createHash('sha256')
    .update([total, iso(), user.id, user.name, user.role, user.department].join('|'))
    .digest('hex')
    .slice(0, 24)

const totalVersions = ({ versions }: Loaded) =>
  Object.values(versions).reduce((total, table) => total + [...table.values()].reduce((sum, v) => sum + v, 0), 0)

function response(user: User, { database, versions }: Loaded): SharedResponse {
  const data = sharedDataFor(database, user)
  const lists = Object.fromEntries(
    TABLES.map(({ key }) => [key, data[key].map((item: Item) => ({ ...item, rev: versions[key].get(item.id) }))]),
  )
  return {
    changed: true,
    revision: revisionOf(user, totalVersions({ database, versions })),
    data: { ...data, ...lists, settings: { ...data.settings, rev: versions.settings.get(SETTINGS_ID) } },
  }
}

/** Datos que puede ver el usuario; si ya tiene la última versión, solo se le confirma. */
export const readShared = (user: User, revision: string): Promise<SharedResponse> =>
  db().begin('isolation level repeatable read read only', async (tx): Promise<SharedResponse> => {
    const totals = await Promise.all(
      [...TABLES.map(({ table }) => table), 'settings'].map(
        (table) => tx<{ total: number }[]>`select coalesce(sum(version), 0)::int as total from ${tx(table)}`,
      ),
    )
    const total = totals.reduce((sum, [row]) => sum + row.total, 0)
    if (revision === revisionOf(user, total)) return { changed: false }
    return response(user, await load(tx))
  })

interface NewFile {
  id: string
  name: string
  content: Buffer
}

/** Saca los archivos de la ficha para guardarlos en su propia tabla; en ella queda solo su identificador. */
function extractFiles(holders: { name: string; filename?: string; data?: string; file?: string }[] = []): NewFile[] {
  return holders.flatMap((holder) => {
    if (!holder.data) return []
    const id = `ARC-${randomBytes(12).toString('hex')}`
    const content = Buffer.from(holder.data.slice(holder.data.indexOf(',') + 1), 'base64')
    holder.file = id
    delete holder.data
    return [{ id, name: holder.filename || holder.name, content }]
  })
}

/** Guarda juntas todas las fichas nuevas o modificadas de una tabla. */
async function storeItems(tx: Tx, { key, table, newestFirst }: Table, items: Item[], loaded: Loaded, user: User) {
  // Se registran de la más antigua a la más nueva, para que la lista conserve su orden.
  const ordered = newestFirst ? items.toReversed() : items
  const rows = ordered.map((item) => ({ id: item.id, data: item })) as unknown as postgres.JSONValue
  const saved = await tx<{ id: string; version: number }[]>`
    insert into ${tx(table)} as saved (id, data, updated_by)
    select item.id, item.data, ${user.id} from jsonb_to_recordset(${tx.json(rows)}) as item (id text, data jsonb)
    on conflict (id) do update
    set data = excluded.data, version = saved.version + 1, updated_at = now(), updated_by = excluded.updated_by
    returning id, version
  `
  saved.forEach(({ id, version }) => loaded.versions[key].set(id, version))
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Guarda solo los registros que cambiaron. */
async function storeChanges(tx: Tx, before: Database, loaded: Loaded, user: User) {
  const { database, versions } = loaded
  for (const table of TABLES) {
    const old = new Map<string, Item>(before[table.key].map((item: Item) => [item.id, item]))
    const current: Item[] = database[table.key]
    const changed = current.filter((item) => !same(old.get(item.id), item))
    if (!changed.length) continue
    const ids = new Set(changed.map((item) => item.id))
    const saleFiles =
      table.key === 'sales'
        ? database.sales.filter((s) => ids.has(s.id)).map((s) => ({ id: s.id, files: extractFiles(s.docs) }))
        : []
    const requestFiles =
      table.key === 'requests'
        ? database.requests.filter((r) => ids.has(r.id)).map((r) => ({ id: r.id, files: extractFiles(r.attachments) }))
        : []
    await storeItems(tx, table, changed, loaded, user)
    for (const { id, files } of saleFiles)
      for (const file of files)
        await tx`
          insert into sale_files (id, sale_id, name, content, created_by)
          values (${file.id}, ${id}, ${file.name}, ${file.content}, ${user.id})
        `
    for (const { id, files } of requestFiles)
      for (const file of files)
        await tx`
          insert into request_files (id, request_id, name, content, created_by)
          values (${file.id}, ${id}, ${file.name}, ${file.content}, ${user.id})
        `
  }
  if (!same(before.settings, database.settings)) {
    const [{ version }] = await tx<{ version: number }[]>`
      update settings set data = ${tx.json({ ...database.settings })}, version = version + 1,
        updated_at = now(), updated_by = ${user.id}
      returning version
    `
    versions.settings.set(SETTINGS_ID, version)
  }
}

/** Aplica un cambio con las reglas de la aplicación, comprobadas con los datos vigentes de la base. */
export const runOperation = (user: User, op: Operation): Promise<SharedResponse> =>
  db().begin(async (tx): Promise<SharedResponse> => {
    await lockWrites(tx)
    const loaded = await load(tx)
    const current = Object.values(loaded.versions)
      .map((table) => table.get(op.id))
      .find((v) => v !== undefined)
    if (op.rev !== undefined && op.rev !== current) throw new HttpError(409, CONFLICT)

    const before = structuredClone(loaded.database)
    const problem = applyOperation(loaded.database, user, op)
    if (problem) throw new HttpError(422, problem)
    signChanges(before, loaded.database, user)
    await storeChanges(tx, before, loaded, user)
    await tx`
      insert into audit_log (user_id, action, entity, entity_id)
      values (${user.id}, ${op.type}, ${op.type.split('-')[0]}, ${op.id})
    `
    return response(user, loaded)
  })

export interface StoredFile {
  name: string
  content: Uint8Array<ArrayBuffer>
}

/** Archivo de una venta, solo si el usuario puede ver ese documento, o de un requerimiento, que ven todas las áreas. */
export async function readFile(id: string, canRead: (sale: Sale) => boolean): Promise<StoredFile | null> {
  const [row] = await db()<{ name: string; content: Buffer; sale: Sale | null }[]>`
    select f.name, f.content, s.data as sale from sale_files f join sales s on s.id = f.sale_id where f.id = ${id}
    union all
    select name, content, null from request_files where id = ${id}
  `
  if (!row || (row.sale && !canRead(row.sale))) return null
  return { name: row.name, content: new Uint8Array(row.content) }
}

/** Al cambiar el nombre de una persona, su trabajo sigue siendo suyo. */
export async function renameOwner(tx: Tx, oldName: string, newName: string, by: string) {
  for (const table of ['sales', 'customers', 'requests', 'posts'])
    await tx`
      update ${tx(table)}
      set data = jsonb_set(data, '{owner}', to_jsonb(${newName}::text)), version = version + 1,
        updated_at = now(), updated_by = ${by}
      where data ->> 'owner' = ${oldName}
    `
}
