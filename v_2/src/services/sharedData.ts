import { ROLE } from '../data/users'
import type { Agreement, Customer, Database, Sale, SaleLine, User } from '../types'
import { creditExposure } from './finance'
import { canSeeCosts, canSeeDoc, canSeePrices, canSeeSale, hasRole, needStage } from './permissions'
import { saleNotices, type SaleNotice } from './saleAlerts'
import { emptyFinance, isActive } from './sales'
import { stageBlock } from './stages'

/** Resultados que dependen de ventas o importes que el usuario quizá no puede ver. */
export interface Insights {
  notices: SaleNotice[]
  /** Lo que le falta para avanzar a cada venta cuya etapa completa el usuario. */
  blocks: Record<string, string>
  /** Cupo de crédito ocupado por cada cliente, sumando las ventas de todos los asesores. */
  exposure: Record<string, number>
}

/** Datos que comparten todos los equipos, tal como los recibe un usuario. */
export interface SharedData {
  sales: Sale[]
  customers: Customer[]
  agreements: Agreement[]
  insights: Insights
}

export const emptyShared = (): SharedData => ({
  sales: [],
  customers: [],
  agreements: [],
  insights: { notices: [], blocks: {}, exposure: {} },
})

const seesAllCustomers = (user: User) => hasRole(user, ROLE.sales, ROLE.finance)

/** `db` debe tener todos los datos. */
export function insightsFor(db: Database, user: User): Insights {
  const active = db.sales.filter((s) => isActive(s) && !needStage(s.id)(db, user))
  const withCredit = seesAllCustomers(user) ? db.customers.filter((c) => c.credit) : []
  return {
    notices: saleNotices(db, user),
    blocks: Object.fromEntries(active.map((s) => [s.id, stageBlock(db, s)])),
    exposure: Object.fromEntries(withCredit.map((c) => [c.id, creditExposure(db, c)])),
  }
}

const mapLines = (sale: Sale, change: (line: SaleLine) => SaleLine): Sale => ({
  ...sale,
  lines: sale.lines.map(change),
  versions: sale.versions.map((v) => ({ ...v, lines: v.lines.map(change) })),
  docs: sale.docs.map((d) => (d.snapshot ? { ...d, snapshot: { ...d.snapshot, lines: d.snapshot.lines.map(change) } } : d)),
})

const withoutCosts = (sale: Sale): Sale => ({
  ...mapLines(sale, (line) => ({ ...line, cost: 0, shipping: 0, costPending: true })),
  cost: 0,
  supplierPaid: undefined,
})

const withoutCredit = (customer: Customer): Customer => ({ ...customer, credit: undefined })

/** Lo que necesita Bodega para entregar: productos, cantidades y direcciones, sin ningún importe. */
function withoutPrices(sale: Sale): Sale {
  const clean = mapLines(sale, (line) => ({ ...line, price: 0 }))
  return {
    ...clean,
    amount: 0,
    paid: 0,
    quoteTotals: undefined,
    versions: [],
    finance: emptyFinance(),
    links: [],
    payments: [],
    invoice: undefined,
    adjustments: [],
    docs: clean.docs.map((d) =>
      d.snapshot ? { ...d, snapshot: { ...d.snapshot, amount: 0, quoteTotals: undefined } } : d,
    ),
    log: clean.log.filter((entry) => !entry.msg.includes('$')),
  }
}

/** Quita de la venta lo que el rol no puede ver. */
function saleFor(user: User, sale: Sale): Sale {
  let result: Sale = { ...sale, docs: sale.docs.filter((doc) => canSeeDoc(user, doc)) }
  if (!canSeeCosts(user)) result = withoutCosts(result)
  if (!canSeePrices(user)) result = withoutPrices(result)
  if (seesAllCustomers(user)) return result
  return {
    ...result,
    customerSnapshot: result.customerSnapshot && withoutCredit(result.customerSnapshot),
    versions: result.versions.map((v) => ({ ...v, customer: withoutCredit(v.customer) })),
    invoice: result.invoice?.customer
      ? { ...result.invoice, customer: withoutCredit(result.invoice.customer) }
      : result.invoice,
    docs: result.docs.map((d) =>
      d.snapshot?.customerSnapshot
        ? { ...d, snapshot: { ...d.snapshot, customerSnapshot: withoutCredit(d.snapshot.customerSnapshot) } }
        : d,
    ),
  }
}

/** Lo único que sale del servidor hacia el navegador de cada persona. */
export function sharedDataFor(db: Database, user: User): SharedData {
  const sales = db.sales.filter((s) => canSeeSale(user, s)).map((s) => saleFor(user, s))
  const linked = new Set(sales.map((s) => s.customerId))
  return {
    sales,
    customers: seesAllCustomers(user)
      ? db.customers
      : db.customers.filter((c) => linked.has(c.id)).map(withoutCredit),
    agreements: hasRole(user, ROLE.sales, ROLE.purchases, ROLE.finance) ? db.agreements : [],
    insights: insightsFor(db, user),
  }
}
