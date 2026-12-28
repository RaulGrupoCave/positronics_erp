import { SALE_STAGE } from '../data/constants'
import type { Customer, Database, DocSnapshot, Finance, LogEntry, Sale, SaleDoc } from '../types'
import { stamp } from '../utils/dates'
import { round, sum } from '../utils/format'
import { customerError } from './customers'

export const INVOICE_ATTACHED = 'Comprobante adjunto (demo)'
export const LINK_PENDING = 'Pendiente de integración'
export const LINK_REVOKED = 'Revocado'
const REFUND = 'Reembolso'
const ADJUSTMENT_CONFIRMED = 'Confirmado (demo)'

export const confirmedSales = (sales: Sale[]) => sales.filter((s) => s.stage >= SALE_STAGE.order && !s.cancelled)

export const isClosed = (s: Sale) => s.stage >= SALE_STAGE.closed

/** Cobro neto: lo pagado menos los reembolsos confirmados. */
export const netPaid = (s: Sale) =>
  round(
    Math.max(
      0,
      s.paid -
        sum(
          s.adjustments.filter((a) => a.type === REFUND && a.status === ADJUSTMENT_CONFIRMED),
          (a) => a.amount,
        ),
    ),
  )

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

const snapshotOf = (sale: Sale): DocSnapshot =>
  structuredClone({
    customerSnapshot: sale.customerSnapshot,
    lines: sale.lines,
    client: sale.client,
    amount: sale.amount,
    quoteTotals: sale.quoteTotals,
  })

/** Datos con los que se imprime un documento: los de su versión, los de su copia o, si es antiguo, los actuales. */
export function documentData(sale: Sale, doc: SaleDoc): DocSnapshot {
  const version = doc.version ? sale.versions.find((v) => v.number === doc.version) : undefined
  if (version)
    return {
      customerSnapshot: version.customer,
      lines: version.lines,
      client: version.customer.name,
      amount: version.totals.amount,
      quoteTotals: version.totals,
    }
  return doc.snapshot ?? sale
}

/** Los documentos automáticos no se duplican y guardan una copia de los datos con los que se generan. */
export function addDoc(sale: Sale, name: string, type = 'Automático', extra: Partial<SaleDoc> = {}) {
  sale.docs = sale.docs ?? []
  const automatic = type === 'Automático'
  if (automatic && sale.docs.some((d) => d.name === name)) return
  sale.docs.push({ name, type, ...(automatic && { snapshot: snapshotOf(sale) }), ...extra })
}
