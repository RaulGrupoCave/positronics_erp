import type { Database, StoredDatabase } from '../types'
import { emptyFinance } from './sales'

/**
 * Completa los datos guardados por versiones anteriores sin quitar ni cambiar lo existente.
 * Aplicarla varias veces da el mismo resultado.
 */
export function completeDatabase(stored: StoredDatabase): Database {
  return {
    ...stored,
    customers: stored.customers ?? [],
    agreements: stored.agreements ?? [],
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
