import { LINK_PURPOSE, PAYMENT_MODE, SALE_STAGE } from '../data/constants'
import type { Attachment, Database, Invoice, Payment, PaymentLink, Sale } from '../types'
import { stamp } from '../utils/dates'
import { money, round, sum, uid } from '../utils/format'
import { financeGateError, isExpired } from './finance'
import {
  addDoc,
  addLog,
  CANCELLED_MESSAGE,
  hasInvoice,
  INVOICE_ATTACHED,
  LINK_PENDING,
  LINK_REVOKED,
  netPaid,
  revokePendingLinks,
  saleBalance,
  saleCustomer,
} from './sales'

export const PAYMENT_RECONCILED = 'Conciliado (demo)'

export type LinkValues = Pick<PaymentLink, 'purpose' | 'amount' | 'until'>
export type PaymentValues = Pick<Payment, 'method' | 'reference' | 'amount' | 'date'>
export type InvoiceValues = Pick<Invoice, 'status' | 'reference'>

/** Parte del anticipo autorizado que todavía no se ha cobrado. */
export const pendingAdvance = (sale: Sale) =>
  sale.finance.mode === PAYMENT_MODE.advance
    ? round(Math.max(0, (sale.finance.advance ?? 0) - netPaid(sale)))
    : 0

/** Importe comprometido en solicitudes pendientes que no han vencido. */
const activeLinksAmount = (sale: Sale) =>
  sum(
    sale.links.filter((l) => l.status === LINK_PENDING && !isExpired(l.until)),
    (l) => l.amount,
  )

/** Motivo por el que no se puede preparar la solicitud de enlace; vacío si es válida. */
export function linkError(db: Database, sale: Sale, { purpose, amount, until }: LinkValues): string {
  const gate = financeGateError(db, sale)
  if (gate) return gate
  if (!(amount > 0)) return 'El importe debe ser mayor que cero.'
  if (purpose === LINK_PURPOSE.balance && amount !== saleBalance(sale))
    return `El enlace «Total / saldo» debe ser por el saldo exacto: ${money(saleBalance(sale))}.`
  if (purpose === LINK_PURPOSE.advance && amount !== pendingAdvance(sale))
    return pendingAdvance(sale)
      ? `El anticipo debe ser por lo que falta del autorizado: ${money(pendingAdvance(sale))}.`
      : 'Esta venta no tiene un anticipo autorizado pendiente.'
  if (isExpired(until)) return 'El vencimiento no puede ser anterior a hoy.'
  if (round(amount + activeLinksAmount(sale)) > saleBalance(sale))
    return 'La suma de solicitudes pendientes supera el saldo. Revoca las anteriores si corresponde.'
  return ''
}

/** Prepara una solicitud; no crea un enlace cobrable. */
export function addPaymentLink(sale: Sale, values: LinkValues) {
  sale.links.push({
    id: uid('LP'),
    ...values,
    status: LINK_PENDING,
    created: stamp(),
    version: sale.versions.length,
    provider: 'Kushki',
  })
  addLog(sale, `Solicitud de enlace preparada · ${values.purpose} · ${money(values.amount)} · no es un cobro`)
}

export function revokeLink(sale: Sale, linkId: string) {
  const link = sale.links.find((l) => l.id === linkId)
  if (link?.status !== LINK_PENDING) return
  link.status = LINK_REVOKED
  addLog(sale, `Solicitud de enlace revocada · ${link.purpose} · ${money(link.amount)}`)
}

const cleanReference = (value: string) => value.trim().replace(/\s+/g, ' ')
const referenceKey = (value: string) => cleanReference(value).toLowerCase()

/** Motivo por el que no se puede registrar el cobro; vacío si es válido. */
export function paymentError(db: Database, sale: Sale, { reference, amount, date }: PaymentValues): string {
  if (sale.cancelled) return CANCELLED_MESSAGE
  if (!saleCustomer(db, sale)) return 'Vincula una ficha de cliente completa.'
  const key = referenceKey(reference)
  if (!key) return 'Ingresa la referencia del cobro.'
  if (db.sales.some((s) => s.payments.some((p) => referenceKey(p.reference) === key)))
    return 'Ya existe un cobro con esta referencia.'
  if (!date) return 'Ingresa la fecha del cobro.'
  if (!(amount > 0)) return 'El importe debe ser mayor que cero.'
  if (amount > saleBalance(sale)) return `El importe no puede superar el saldo: ${money(saleBalance(sale))}.`
  return ''
}

/** Registra un cobro simulado. Las solicitudes de enlace pendientes dejan de valer. */
export function addPayment(sale: Sale, values: PaymentValues) {
  const reference = cleanReference(values.reference)
  sale.payments.push({ id: uid('PAG'), ...values, reference, status: PAYMENT_RECONCILED })
  sale.paid = round(sale.paid + values.amount)
  revokePendingLinks(sale)
  addLog(sale, `Cobro simulado registrado · ${values.method} · ${reference} · ${money(values.amount)}`)
}

/** Motivo por el que la venta no admite facturación en este momento; vacío si la admite. */
export function invoiceBlock(db: Database, sale: Sale): string {
  if (hasInvoice(sale)) return 'Ya existe un comprobante registrado para esta venta.'
  if (sale.stage < SALE_STAGE.saleInvoice) return 'La facturación corresponde a la etapa 8 o posterior.'
  return financeGateError(db, sale)
}

/** Motivo por el que no se puede registrar la facturación; vacío si es válida. */
export function invoiceError(db: Database, sale: Sale, values: InvoiceValues, fileName?: string): string {
  const block = invoiceBlock(db, sale)
  if (block) return block
  if (values.status !== INVOICE_ATTACHED)
    return sale.invoice ? 'Ya existe una solicitud de emisión para esta venta.' : ''
  if (!values.reference.trim()) return 'Ingresa la referencia del comprobante de prueba.'
  if (!fileName || !/\.(xml|pdf)$/i.test(fileName)) return 'Adjunta el comprobante de prueba en XML o PDF.'
  return ''
}

/** Registra una solicitud o un comprobante de prueba; no emite nada ante el SRI. */
export function registerInvoice(db: Database, sale: Sale, values: InvoiceValues, file?: Attachment) {
  sale.invoice = {
    status: values.status,
    amount: sale.amount,
    reference: values.reference.trim() || 'Pendiente',
    customer: structuredClone(saleCustomer(db, sale) ?? null),
    at: stamp(),
  }
  if (file) addDoc(sale, `Factura venta · ${file.name}`, 'Adjunto', { data: file.data, filename: file.name })
  addLog(sale, `Facturación · ${values.status} · sin emisión ante el SRI`)
}
