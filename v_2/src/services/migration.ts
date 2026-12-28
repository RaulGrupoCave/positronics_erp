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
  const users = [...stored, ...missing]
  if (users.some((u) => u.active && u.role === ROLE.coordinator)) return users
  const fallback = demoUsers().find((u) => u.role === ROLE.coordinator)
  return users.map((u) =>
    u.id === fallback?.id ? { ...u, active: true, role: fallback.role, department: fallback.department } : u,
  )
}

/**
 * Completa los datos guardados por versiones anteriores sin quitar ni cambiar lo existente.
 * Aplicarla varias veces da el mismo resultado.
 */
export function completeDatabase(stored: StoredDatabase): Database {
  return {
    ...stored,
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
