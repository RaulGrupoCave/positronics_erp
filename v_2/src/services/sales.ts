import { SALE_STAGE } from '../data/constants'
import type { LogEntry, Sale, SaleDoc } from '../types'
import { stamp } from '../utils/dates'

export const confirmedSales = (sales: Sale[]) => sales.filter((s) => s.stage >= SALE_STAGE.order && !s.cancelled)

export const isClosed = (s: Sale) => s.stage >= SALE_STAGE.closed

export function addLog(target: { log: LogEntry[] }, msg: string) {
  target.log = [...(target.log ?? []), { at: stamp(), msg }]
}

/** Los documentos automáticos no se duplican dentro del expediente. */
export function addDoc(sale: Sale, name: string, type = 'Automático', extra: Partial<SaleDoc> = {}) {
  sale.docs = sale.docs ?? []
  if (type === 'Automático' && sale.docs.some((d) => d.name === name)) return
  sale.docs.push({ name, type, ...extra })
}
