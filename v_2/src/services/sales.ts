import {
  ADJUSTMENT_CONFIRMED,
  ADJUSTMENT_REQUESTED,
  ADJUSTMENT_TYPE,
  billingOptions,
  financeStatuses,
  INVOICE_CORRECTIONS,
  PAYMENT_MODE,
  SALE_STAGE,
} from '../data/constants'
import type { Customer, Database, DocSnapshot, Finance, LogEntry, Sale, SaleDoc } from '../types'
import { iso, stamp } from '../utils/dates'
import { round, sum } from '../utils/format'
import { customerError } from './customers'

export const INVOICE_REQUESTED = 'Solicitud de emisión'
export const INVOICE_ATTACHED = 'Comprobante adjunto (demo)'
export const LINK_PENDING = 'Pendiente de integración'
export const LINK_REVOKED = 'Revocado'
export const CANCELLED_MESSAGE = 'La operación está cancelada.'

export const confirmedSales = (sales: Sale[]) => sales.filter((s) => s.stage >= SALE_STAGE.order && !s.cancelled)

export const isClosed = (s: Sale) => s.stage >= SALE_STAGE.closed

/** Venta en curso: ni cerrada ni cancelada. */
export const isActive = (s: Sale) => !isClosed(s) && !s.cancelled

const confirmedAdjustments = (s: Sale, types: string[]) =>
  sum(
    s.adjustments.filter((a) => types.includes(a.type) && a.status === ADJUSTMENT_CONFIRMED),
    (a) => a.amount,
  )

export const pendingAdjustments = (s: Sale) => s.adjustments.filter((a) => a.status === ADJUSTMENT_REQUESTED)

/** Cobro neto: lo pagado menos los reembolsos confirmados. */
export const netPaid = (s: Sale) => round(Math.max(0, s.paid - confirmedAdjustments(s, [ADJUSTMENT_TYPE.refund])))

/** Factura neta: lo facturado menos las anulaciones y notas de crédito confirmadas. */
export const netInvoice = (s: Sale) =>
  round(Math.max(0, (s.invoice?.amount ?? 0) - confirmedAdjustments(s, INVOICE_CORRECTIONS)))

/** Saldo pendiente. Una solicitud de emisión también cuenta como factura. */
export const saleBalance = (s: Sale) =>
  round(Math.max(0, (s.invoice ? netInvoice(s) : s.amount) - netPaid(s)))

/** Cartera vencida: pasó el vencimiento y todavía hay saldo. */
export const isOverdue = (s: Sale) =>
  !s.cancelled && !!s.finance.due && s.finance.due < iso() && saleBalance(s) > 0

export const emptyFinance = (): Finance => ({
  mode: PAYMENT_MODE.cash,
  status: financeStatuses[0],
  billing: billingOptions[0],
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

/** Las solicitudes pendientes dejan de valer cuando cambian el importe o el saldo de la venta. */
export function revokePendingLinks(sale: Sale) {
  sale.links.forEach((link) => {
    if (link.status === LINK_PENDING) link.status = LINK_REVOKED
  })
}

export const hasInvoice = (sale: Sale) => sale.invoice?.status === INVOICE_ATTACHED

/** El comprador de un comprobante ya registrado no puede cambiarse. */
export const canChangeCustomer = (sale: Sale) => !hasInvoice(sale)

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

/** Genera de nuevo un documento automático con los datos vigentes y sustituye al anterior. */
export function renewDoc(sale: Sale, name: string) {
  const docs = sale.docs ?? []
  sale.docs = docs.filter((d) => d.type !== 'Automático' || d.name !== name)
  if (sale.docs.length < docs.length) addLog(sale, `${name} actualizada con los datos vigentes de la venta.`)
  addDoc(sale, name)
}
