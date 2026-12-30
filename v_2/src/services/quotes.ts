import { QUOTE_VALID_DAYS, SALE_STAGE } from '../data/constants'
import type { Customer, QuoteDraft, QuoteTotals, QuoteVersion, Sale, SaleLine } from '../types'
import { iso, stamp } from '../utils/dates'
import { money, round, sum } from '../utils/format'
import { customerError } from './customers'
import { addDoc, addLog, CANCELLED_MESSAGE, netPaid, revokePendingLinks, setCustomer } from './sales'

export const QUOTE_ACCEPTED = 'Aceptada'
export const quoteDecisions = [QUOTE_ACCEPTED, 'Solicitar cambios']

/** Borrador vacío del cotizador; el asesor y el canal elegidos se conservan. */
export const emptyQuote = (): Omit<QuoteDraft, 'owner' | 'channel'> => ({
  reviseId: '',
  reviseRev: undefined,
  taxId: '',
  customerId: '',
  lines: [],
  discount: '',
  shipping: '',
  rate: '',
})

export const linesCost = (lines: SaleLine[]) => round(sum(lines, (l) => l.qty * (l.cost + l.shipping)))

/** Hay productos sin costo conocido, así que el costo y el margen no se pueden calcular. */
export const hasPendingCost = (lines: SaleLine[]) => lines.some((l) => l.costPending)

export function quoteTotals(draft: Pick<QuoteDraft, 'lines' | 'discount' | 'shipping' | 'rate'>): QuoteTotals {
  const subtotal = round(sum(draft.lines, (l) => l.qty * l.price))
  const discount = round(Number(draft.discount))
  const shipping = round(Number(draft.shipping))
  const rate = Number(draft.rate)
  const tax = round(((subtotal - discount + shipping) * rate) / 100)
  return { subtotal, discount, shipping, rate, tax, amount: round(subtotal - discount + shipping + tax) }
}

/** Motivo por el que no se puede guardar la cotización; vacío si es válida. */
export function quoteError(customer: Customer | undefined, lines: SaleLine[], totals: QuoteTotals): string {
  if (!customer || customerError(customer) || !lines.length)
    return 'Selecciona un cliente con ficha completa y agrega al menos un producto.'
  if (totals.discount < 0 || totals.shipping < 0 || totals.rate < 0)
    return 'El descuento, el envío y el impuesto no pueden ser negativos.'
  if (totals.rate > 100) return 'El impuesto no puede superar el 100 %.'
  if (totals.discount > totals.subtotal) return 'El descuento no puede superar el subtotal.'
  if (totals.amount <= 0) return 'El total de la cotización debe ser mayor que cero.'
  return ''
}

/** Motivo por el que la operación ya no admite otra versión de su cotización. */
export function reviseError(sale: Sale): string {
  if (sale.cancelled) return CANCELLED_MESSAGE
  if (sale.stage > SALE_STAGE.purchaseCheck)
    return 'Solicita una corrección financiera para una operación posterior a compras.'
  if (netPaid(sale) > 0)
    return 'Hay cobros registrados. Solicita una corrección financiera antes de modificar el valor.'
  return ''
}

/** Carga en el cotizador los datos vigentes de una operación existente. */
export const quoteFromSale = (sale: Sale, customer: Customer): QuoteDraft => ({
  reviseId: sale.id,
  reviseRev: sale.rev,
  taxId: customer.taxId,
  customerId: customer.id,
  owner: sale.owner,
  channel: sale.channel,
  lines: structuredClone(sale.lines),
  discount: String(sale.quoteTotals?.discount ?? ''),
  shipping: String(sale.quoteTotals?.shipping ?? ''),
  rate: String(sale.quoteTotals?.rate ?? ''),
})

/** Añade una versión a la operación. Exige una nueva aceptación y conserva intactas las anteriores. */
export function addQuoteVersion(sale: Sale, customer: Customer, draft: QuoteDraft) {
  const totals = quoteTotals(draft)
  const number = sale.versions.length + 1
  setCustomer(sale, customer)
  Object.assign(sale, {
    channel: draft.channel,
    owner: draft.owner,
    stage: SALE_STAGE.quote,
    amount: totals.amount,
    cost: linesCost(draft.lines),
    lines: structuredClone(draft.lines),
    quoteTotals: totals,
  } satisfies Partial<Sale>)
  sale.versions.push({
    number,
    at: stamp(),
    customer: structuredClone(customer),
    lines: structuredClone(draft.lines),
    totals: { ...totals },
  })
  // Cada versión renueva la vigencia; una fecha posterior puesta a mano se respeta.
  const until = iso(QUOTE_VALID_DAYS)
  const validUntil = (sale.finance.validUntil ?? '') > until ? sale.finance.validUntil : until
  sale.finance = { ...sale.finance, status: 'Pendiente', accepted: false, supply: false, validUntil }
  revokePendingLinks(sale)
  addDoc(sale, `Cotización v${number}`, 'Automático', { version: number })
  addLog(sale, `Cotización v${number} guardada. Requiere nueva aceptación y validación.`)
}

/** Motivo por el que ya no se puede registrar la respuesta del cliente. */
export function decisionError(sale: Sale): string {
  if (sale.cancelled) return CANCELLED_MESSAGE
  if (!sale.versions.length || sale.stage > SALE_STAGE.purchaseCheck || sale.invoice)
    return 'Esta versión ya no está disponible para una decisión comercial.'
  if (sale.finance.validUntil && sale.finance.validUntil < iso()) return 'La cotización está vencida.'
  return ''
}

/** Registra la respuesta del cliente a la última versión. */
export function decideQuote(sale: Sale, status: string, evidence: string) {
  const version = sale.versions.at(-1)
  if (!version) return
  version.decision = { status, evidence, at: stamp() }
  sale.finance.accepted = status === QUOTE_ACCEPTED
  if (!sale.finance.accepted) {
    sale.finance.status = 'Pendiente'
    revokePendingLinks(sale)
  }
  addLog(sale, `Respuesta a cotización v${version.number} · ${status} · ${evidence}`)
}

export const quoteMessage = (sale: Sale, version: QuoteVersion) =>
  `POSI | Cotización ${sale.id} · ${money(version.totals.amount)} · ${version.customer.name} · ` +
  'Adjunta el PDF generado desde el expediente.'

/** Abre un borrador en el programa de correo de la persona; no envía nada. */
export const quoteMailto = (sale: Sale, version: QuoteVersion) =>
  `mailto:${encodeURIComponent(version.customer.email)}` +
  `?subject=${encodeURIComponent(`Cotización POSI ${sale.id}`)}` +
  `&body=${encodeURIComponent(quoteMessage(sale, version))}`
