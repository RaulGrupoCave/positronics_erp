import { QUOTE_WARNING_DAYS, SALE_STAGE, STALLED_DAYS, stageRoles } from '../data/constants'
import { ROLE } from '../data/users'
import type { Database, Sale, User } from '../types'
import { dateLabel, dayOf, daysSince, iso, utcDay, DAY_MS } from '../utils/dates'
import { normalize } from '../utils/format'
import { canSeeSale, hasRole } from './permissions'
import { isActive } from './sales'

export const ALERT_KIND = {
  quote: 'Vigencia de cotización',
  stalled: 'Venta detenida',
  duplicate: 'Posible duplicado',
} as const

interface SaleAlert {
  kind: (typeof ALERT_KIND)[keyof typeof ALERT_KIND]
  sale: Sale
  message: string
  urgent: boolean
}

/** La vigencia de la cotización solo importa hasta la validación de compra. */
const beforeSupplierOrders = (s: Sale) => s.stage < SALE_STAGE.supplierOrders

function quoteAlert(sale: Sale): SaleAlert | undefined {
  if (!sale.versions.length || !beforeSupplierOrders(sale)) return undefined
  const until = sale.finance.validUntil
  const alert = (message: string, urgent = false) => ({ kind: ALERT_KIND.quote, sale, message, urgent })
  // Sin fecha nunca avisaría: se pide mientras el cliente todavía no responde.
  if (!until)
    return sale.stage === SALE_STAGE.quote
      ? alert('La cotización no tiene fecha de vigencia. Regístrala en «Condiciones / aprobación».')
      : undefined
  const days = Math.round((utcDay(until) - utcDay(iso())) / DAY_MS)
  if (days < 0) return alert(`La cotización venció el ${dateLabel(until)}.`, true)
  if (days > QUOTE_WARNING_DAYS) return undefined
  return alert(
    days === 0 ? 'La cotización vence hoy.' : `La cotización vence en ${days} ${days === 1 ? 'día' : 'días'}.`,
    days === 0,
  )
}

/** Días sin nada nuevo en el historial: ni etapas, ni cobros, ni llamadas o comentarios. */
const daysStalled = (sale: Sale) => {
  const last = sale.log.at(-1)?.at
  return daysSince(last ? dayOf(new Date(last)) : sale.created)
}

const sameClient = (a: Sale, b: Sale) =>
  a.customerId && b.customerId ? a.customerId === b.customerId : normalize(a.client) === normalize(b.client)

/** Mismo importe, algún producto en común o una de las dos aún sin productos. */
const looksRepeated = (a: Sale, b: Sale) =>
  !a.lines.length ||
  !b.lines.length ||
  (a.amount > 0 && a.amount === b.amount) ||
  a.lines.some((line) => b.lines.some((other) => other.sku === line.sku))

/** Otras ventas en curso que podrían ser la misma. Deja de avisar cuando ambas ya tienen pedidos a proveedores. */
const duplicatesOf = (db: Database, sale: Sale) =>
  db.sales.filter(
    (s) =>
      s.id !== sale.id &&
      isActive(s) &&
      (beforeSupplierOrders(s) || beforeSupplierOrders(sale)) &&
      sameClient(s, sale) &&
      looksRepeated(s, sale),
  )

function duplicateAlert(db: Database, user: User, sale: Sale): SaleAlert | undefined {
  const matches = duplicatesOf(db, sale)
  if (!matches.length) return undefined
  const visible = matches.filter((s) => canSeeSale(user, s)).map((s) => s.id)
  // Un asesor no ve las ventas de otros: se le avisa sin mostrarle los datos.
  const message = visible.length
    ? `El mismo cliente tiene otra venta parecida en curso: ${visible.join(', ')}.`
    : 'Otro asesor tiene una venta parecida en curso con este cliente. Consúltalo con tu gerente.'
  return { kind: ALERT_KIND.duplicate, sale, message, urgent: true }
}

/** Avisos de una venta para el usuario. `db` debe tener todas las ventas, también las que él no ve. */
function alertsOf(db: Database, user: User, sale: Sale): SaleAlert[] {
  if (!isActive(sale) || !canSeeSale(user, sale)) return []
  const sells = hasRole(user, ROLE.sales)
  const alerts: (SaleAlert | undefined)[] = []
  if (sells) alerts.push(duplicateAlert(db, user, sale), quoteAlert(sale))
  const days = daysStalled(sale)
  // Avisa a Comercial y también al área que debe completar la etapa.
  if (days >= STALLED_DAYS && (sells || hasRole(user, stageRoles[sale.stage])))
    alerts.push({
      kind: ALERT_KIND.stalled,
      sale,
      message: `Lleva ${days} días sin movimientos. Le corresponde a ${stageRoles[sale.stage]}.`,
      urgent: false,
    })
  return alerts.filter((a) => a !== undefined)
}

/** Avisos de todas las ventas del usuario, primero los urgentes. Cada duplicado aparece una vez, en la venta más nueva. */
function saleAlerts(db: Database, user: User): SaleAlert[] {
  // Las ventas nuevas se guardan al principio de la lista.
  const hasNewer = (sale: Sale) =>
    duplicatesOf(db, sale).some((s) => canSeeSale(user, s) && db.sales.indexOf(s) < db.sales.indexOf(sale))
  return db.sales
    .flatMap((sale) => alertsOf(db, user, sale))
    .filter((a) => a.kind !== ALERT_KIND.duplicate || !hasNewer(a.sale))
    .sort((a, b) => Number(b.urgent) - Number(a.urgent))
}

/** Aviso sin los datos de la venta, para enviarlo desde el servidor. */
export interface SaleNotice extends Omit<SaleAlert, 'sale'> {
  saleId: string
  /** Figura en la bandeja; un duplicado repetido solo se muestra dentro de su venta. */
  listed: boolean
}

/** Avisos del usuario, primero los urgentes. `db` debe tener todas las ventas, también las que él no ve. */
export function saleNotices(db: Database, user: User): SaleNotice[] {
  const listed = saleAlerts(db, user)
  const key = ({ kind, sale }: SaleAlert) => `${kind}|${sale.id}`
  const shown = new Set(listed.map(key))
  const rest = db.sales.flatMap((sale) => alertsOf(db, user, sale)).filter((a) => !shown.has(key(a)))
  const toNotice = (isListed: boolean) => (alert: SaleAlert): SaleNotice => ({
    kind: alert.kind,
    saleId: alert.sale.id,
    message: alert.message,
    urgent: alert.urgent,
    listed: isListed,
  })
  return [...listed.map(toNotice(true)), ...rest.map(toNotice(false))]
}
