import { demoUsers, ROLE } from '../data/users'
import type { Database, StoredDatabase, User } from '../types'
import { normalize } from '../utils/format'
import { emptyFinance } from './sales'

/** Añade los usuarios de ejemplo que falten y asegura que alguien pueda administrar a los demás. */
function completeUsers(stored: User[] = []): User[] {
  const missing = demoUsers().filter(
    (demo) =>
      !stored.some((u) => u.id === demo.id || u.email === demo.email || normalize(u.name) === normalize(demo.name)),
  )
  // Las fichas guardadas antes de existir la cédula reciben la de su usuario de ejemplo, o quedan sin ella.
  const users = [...stored, ...missing].map((u) => ({
    ...u,
    nationalId: u.nationalId ?? demoUsers().find((demo) => demo.id === u.id)?.nationalId ?? '',
  }))
  if (users.some((u) => u.active && u.role === ROLE.coordinator)) return users
  const fallback = demoUsers().find((u) => u.role === ROLE.coordinator)
  return users.map((u) =>
    u.id === fallback?.id ? { ...u, active: true, role: fallback.role, department: fallback.department } : u,
  )
}

/** Identificador para los registros guardados cuando todavía no lo tenían. */
const withId = <T extends { id?: string }>(items: T[], prefix: string) =>
  items.map((item, i) => ({ ...item, id: item.id ?? `${prefix}-${String(i + 1).padStart(3, '0')}` }))

/**
 * Completa los datos guardados por versiones anteriores sin quitar ni cambiar lo existente.
 * Aplicarla varias veces da el mismo resultado.
 */
export function completeDatabase(stored: StoredDatabase): Database {
  return {
    ...stored,
    suppliers: withId(stored.suppliers, 'PV'),
    campaigns: withId(stored.campaigns, 'CAM'),
    batches: withId(stored.batches, 'IMP'),
    customers: stored.customers ?? [],
    agreements: stored.agreements ?? [],
    users: completeUsers(stored.users),
    sales: stored.sales.map((sale) => ({
      ...sale,
      versions: sale.versions ?? [],
      links: sale.links ?? [],
      payments: sale.payments ?? [],
      adjustments: sale.adjustments ?? [],
      finance: sale.finance ?? emptyFinance(),
    })),
  }
}
