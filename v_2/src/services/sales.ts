import { SALE_STAGE } from '../data/constants'
import type { Customer, Database, Finance, LogEntry, Sale, SaleDoc } from '../types'
import { stamp } from '../utils/dates'
import { customerError } from './customers'

export const INVOICE_ATTACHED = 'Comprobante adjunto (demo)'

export const confirmedSales = (sales: Sale[]) => sales.filter((s) => s.stage >= SALE_STAGE.order && !s.cancelled)

export const isClosed = (s: Sale) => s.stage >= SALE_STAGE.closed

export const emptyFinance = (): Finance => ({
  mode: 'Contado',
  status: 'Pendiente',
  billing: 'Solicitud a Financiero',
})

/** Datos comerciales y financieros con los que empieza toda venta nueva. */
export const newSaleRecords = (): Pick<Sale, 'versions' | 'finance' | 'links' | 'payments' | 'adjustments'> => ({
  versions: [],
  finance: emptyFinance(),
  links: [],
  payments: [],
  adjustments: [],
})

/** Vincula la ficha y guarda una copia: los cambios posteriores del cliente no alteran la venta. */
export function setCustomer(sale: Sale, customer: Customer) {
  sale.customerId = customer.id
  sale.client = customer.name
  sale.customerSnapshot = structuredClone(customer)
}

/** El comprador de un comprobante ya registrado no puede cambiarse. */
export const canChangeCustomer = (sale: Sale) => sale.invoice?.status !== INVOICE_ATTACHED

/** Ficha vinculada a la venta, solo si está completa. */
export function saleCustomer(db: Database, sale: Sale): Customer | undefined {
  const customer = db.customers.find((c) => c.id === sale.customerId)
  return customer && !customerError(customer) ? customer : undefined
}

export function addLog(target: { log: LogEntry[] }, msg: string) {
  target.log = [...(target.log ?? []), { at: stamp(), msg }]
}

/** Los documentos automáticos no se duplican dentro del expediente. */
export function addDoc(sale: Sale, name: string, type = 'Automático', extra: Partial<SaleDoc> = {}) {
  sale.docs = sale.docs ?? []
  if (type === 'Automático' && sale.docs.some((d) => d.name === name)) return
  sale.docs.push({ name, type, ...extra })
}
