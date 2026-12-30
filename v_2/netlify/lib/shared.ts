import { createHash, randomBytes } from 'node:crypto'
import process from 'node:process'
import type postgres from 'postgres'
import { signChanges } from '../../src/services/audit.ts'
import { applyOperation, type Operation } from '../../src/services/operations.ts'
import type { SharedResponse } from '../../src/services/api.ts'
import { sharedDataFor } from '../../src/services/sharedData.ts'
import type { Agreement, Customer, Database, Sale, User } from '../../src/types/index.ts'
import { iso } from '../../src/utils/dates.ts'
import { toUser, type UserRow } from './auth.ts'
import { db } from './db.ts'
import { HttpError } from './http.ts'

// El servidor trabaja en hora universal: sin esto, desde las 19:00 las fechas serían las del día siguiente.
process.env.TZ = 'America/Guayaquil'

type Tx = postgres.TransactionSql
type Item = Sale | Customer | Agreement

/** Tablas que se leen y guardan completas; cada fila es una ficha. */
const TABLES = ['sales', 'customers', 'agreements'] as const
type Table = (typeof TABLES)[number]

const CONFLICT = 'Otra persona guardó cambios mientras editabas. Cierra este panel, revisa los datos actuales y repite tu cambio.'

/** Turno único para escribir: evita que dos personas usen a la vez el mismo cupo o la misma referencia de cobro. */
export const lockWrites = (tx: Tx) => tx`select pg_advisory_xact_lock(820261230)`

interface Loaded {
  database: Database
  /** Versión guardada de cada registro, por tabla e identificador. */
  versions: Record<Table, Map<string, number>>
}

async function readTable<T extends Item>(tx: Tx, table: Table, versions: Map<string, number>): Promise<T[]> {
  const rows = await tx<{ id: string; data: T; version: number }[]>`
    select id, data, version from ${tx(table)} order by created_at desc, id desc
  `
  rows.forEach((row) => versions.set(row.id, row.version))
  return rows.map((row) => row.data)
}

async function load(tx: Tx): Promise<Loaded> {
  const versions: Loaded['versions'] = { sales: new Map(), customers: new Map(), agreements: new Map() }
  const users = await tx<UserRow[]>`
    select id, national_id, name, email, department, role, position, active from users order by name
  `
  return {
    versions,
    database: {
      sales: await readTable<Sale>(tx, 'sales', versions.sales),
      customers: await readTable<Customer>(tx, 'customers', versions.customers),
      agreements: await readTable<Agreement>(tx, 'agreements', versions.agreements),
      users: users.map(toUser),
      // Estos datos todavía no se comparten: siguen en el navegador de cada persona.
      products: [],
      suppliers: [],
      requests: [],
      posts: [],
      campaigns: [],
      alerts: [],
      batches: [],
      providerRequests: [],
      settings: { days: 7, threshold: 5, margin: 12 },
    },
  }
}

/** Huella de lo que recibe el usuario: cambia al guardar algo, al empezar el día o si cambia su ficha. */
const revisionOf = (user: User, total: number) =>
  createHash('sha256')
    .update([total, iso(), user.id, user.name, user.role, user.department].join('|'))
    .digest('hex')
    .slice(0, 24)

const totalVersions = ({ versions }: Loaded) =>
  TABLES.reduce((total, table) => total + [...versions[table].values()].reduce((sum, v) => sum + v, 0), 0)

function response(user: User, loaded: Loaded): SharedResponse {
  const data = sharedDataFor(loaded.database, user)
  const withRev = <T extends Item>(table: Table, items: T[]): T[] =>
    items.map((item) => ({ ...item, rev: loaded.versions[table].get(item.id) }))
  return {
    changed: true,
    revision: revisionOf(user, totalVersions(loaded)),
    data: {
      ...data,
      sales: withRev('sales', data.sales),
      customers: withRev('customers', data.customers),
      agreements: withRev('agreements', data.agreements),
    },
  }
}

/** Datos que puede ver el usuario; si ya tiene la última versión, solo se le confirma. */
export const readShared = (user: User, revision: string): Promise<SharedResponse> =>
  db().begin('isolation level repeatable read read only', async (tx): Promise<SharedResponse> => {
    const [{ total }] = await tx<{ total: number }[]>`
      select (
        (select coalesce(sum(version), 0) from sales) +
        (select coalesce(sum(version), 0) from customers) +
        (select coalesce(sum(version), 0) from agreements)
      )::int as total
    `
    if (revision === revisionOf(user, total)) return { changed: false }
    return response(user, await load(tx))
  })

interface NewFile {
  id: string
  name: string
  content: Buffer
}

/** Saca los archivos de la ficha de la venta para guardarlos en su propia tabla. */
function extractFiles(sale: Sale): NewFile[] {
  const files: NewFile[] = []
  for (const doc of sale.docs) {
    if (!doc.data) continue
    const id = `ARC-${randomBytes(12).toString('hex')}`
    files.push({
      id,
      name: doc.filename || doc.name,
      content: Buffer.from(doc.data.slice(doc.data.indexOf(',') + 1), 'base64'),
    })
    doc.file = id
    delete doc.data
  }
  return files
}

/** Guarda solo los registros que cambiaron. */
async function storeChanges(tx: Tx, before: Database, { database, versions }: Loaded, user: User) {
  for (const table of TABLES) {
    const old = new Map<string, Item>(before[table].map((item) => [item.id, item]))
    for (const item of database[table]) {
      const previous = old.get(item.id)
      if (previous && JSON.stringify(previous) === JSON.stringify(item)) continue
      const files = table === 'sales' ? extractFiles(item as Sale) : []
      const [{ version }] = await tx<{ version: number }[]>`
        insert into ${tx(table)} as saved (id, data, updated_by)
        values (${item.id}, ${tx.json(item as unknown as postgres.JSONValue)}, ${user.id})
        on conflict (id) do update
        set data = excluded.data, version = saved.version + 1, updated_at = now(), updated_by = excluded.updated_by
        returning version
      `
      versions[table].set(item.id, version)
      for (const file of files)
        await tx`
          insert into sale_files (id, sale_id, name, content, created_by)
          values (${file.id}, ${item.id}, ${file.name}, ${file.content}, ${user.id})
        `
    }
  }
}

/** Aplica un cambio con las reglas de la aplicación, comprobadas con los datos vigentes de la base. */
export const runOperation = (user: User, op: Operation): Promise<SharedResponse> =>
  db().begin(async (tx): Promise<SharedResponse> => {
    await lockWrites(tx)
    const loaded = await load(tx)
    const current = TABLES.map((table) => loaded.versions[table].get(op.id)).find((v) => v !== undefined)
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

/** Archivo de una venta, solo si el usuario puede ver esa venta y ese documento. */
export async function readFile(id: string, canRead: (sale: Sale) => boolean): Promise<StoredFile | null> {
  const [row] = await db()<{ name: string; content: Buffer; data: Sale }[]>`
    select f.name, f.content, s.data from sale_files f join sales s on s.id = f.sale_id where f.id = ${id}
  `
  return row && canRead(row.data) ? { name: row.name, content: new Uint8Array(row.content) } : null
}

/** Al cambiar el nombre de una persona, sus ventas y clientes siguen siendo suyos. */
export async function renameOwner(tx: Tx, oldName: string, newName: string, by: string) {
  for (const table of ['sales', 'customers'])
    await tx`
      update ${tx(table)}
      set data = jsonb_set(data, '{owner}', to_jsonb(${newName}::text)), version = version + 1,
        updated_at = now(), updated_by = ${by}
      where owner = ${oldName}
    `
}
