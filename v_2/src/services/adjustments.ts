import {
  ADJUSTMENT_CONFIRMED,
  ADJUSTMENT_REQUESTED,
  ADJUSTMENT_TYPE,
  INVOICE_CORRECTIONS,
  RETURN_TYPES,
} from '../data/constants'
import type { Adjustment, Sale } from '../types'
import { stamp } from '../utils/dates'
import { money, uid } from '../utils/format'
import { addLog, CANCELLED_MESSAGE, hasInvoice, netInvoice, netPaid, revokePendingLinks } from './sales'

export type AdjustmentValues = Pick<Adjustment, 'type' | 'amount' | 'reason'>
export type AdjustmentDecision = Required<Pick<Adjustment, 'status' | 'evidence'>>

/** Devoluciones y reembolsos se muestran en su propia pantalla. */
export const isReturn = (a: Adjustment) => RETURN_TYPES.includes(a.type)

const isInvoiceCorrection = (a: Adjustment) => INVOICE_CORRECTIONS.includes(a.type)

/** Motivo por el que no se puede solicitar el ajuste; vacío si es válido. */
export function requestError(sale: Sale, { type, amount, reason }: AdjustmentValues): string {
  if (sale.cancelled) return CANCELLED_MESSAGE
  if (!type) return 'Selecciona el tipo de ajuste.'
  if (!(amount >= 0)) return 'El importe no puede ser negativo.'
  if (!reason.trim()) return 'Explica el motivo del ajuste.'
  return ''
}

/** Registra la solicitud; no cambia importes hasta que se confirme. */
export function requestAdjustment(sale: Sale, values: AdjustmentValues) {
  sale.adjustments.push({
    id: uid('AJ'),
    ...values,
    reason: values.reason.trim(),
    status: ADJUSTMENT_REQUESTED,
    at: stamp(),
  })
  addLog(sale, `Solicitud de ajuste · ${values.type} · ${money(values.amount)}`)
}

/** Condición que falta para confirmar el ajuste; vacío si se puede confirmar. */
function confirmError(sale: Sale, adjustment: Adjustment): string {
  const { type, amount } = adjustment
  const invoiced = netInvoice(sale)
  const paid = netPaid(sale)

  if (isInvoiceCorrection(adjustment)) {
    if (!hasInvoice(sale)) return 'Este ajuste requiere un comprobante de prueba registrado.'
    if (!(amount > 0) || amount > invoiced)
      return `El importe debe ser mayor que cero y no superar la factura neta: ${money(invoiced)}.`
    if (type !== ADJUSTMENT_TYPE.partialCredit && amount !== invoiced)
      return `Un ajuste total debe ser por la factura neta completa: ${money(invoiced)}.`
  }
  if (type === ADJUSTMENT_TYPE.refund && (!(amount > 0) || amount > paid))
    return `El reembolso debe ser mayor que cero y no superar el cobro neto: ${money(paid)}.`
  if (type === ADJUSTMENT_TYPE.reinvoice && (!sale.invoice || invoiced > 0))
    return 'Primero registra la corrección total del comprobante original.'
  if (type === ADJUSTMENT_TYPE.cancellation && (hasInvoice(sale) || paid > 0))
    return 'Resuelve primero la facturación y los cobros de la venta.'
  return ''
}

/** Motivo por el que no se puede registrar la decisión; vacío si es válida. */
export function reviewError(sale: Sale, adjustmentId: string, { status, evidence }: AdjustmentDecision): string {
  const adjustment = sale.adjustments.find((a) => a.id === adjustmentId)
  if (!adjustment) return 'La solicitud ya no existe.'
  if (adjustment.status !== ADJUSTMENT_REQUESTED) return 'Esta solicitud ya tiene una decisión registrada.'
  if (!evidence.trim()) return 'Registra la evidencia y la justificación de la decisión.'
  return status === ADJUSTMENT_CONFIRMED ? confirmError(sale, adjustment) : ''
}

/**
 * Registra la decisión simulada. Antes debe comprobarse `reviewError`.
 * El comprobante y los cobros originales se conservan: el efecto se calcula en los valores netos.
 */
export function reviewAdjustment(sale: Sale, adjustmentId: string, { status, evidence }: AdjustmentDecision) {
  const adjustment = sale.adjustments.find((a) => a.id === adjustmentId)
  if (!adjustment) return
  Object.assign(adjustment, { status, evidence: evidence.trim(), reviewed: stamp() } satisfies Partial<Adjustment>)

  if (status === ADJUSTMENT_CONFIRMED) {
    const cancels = adjustment.type === ADJUSTMENT_TYPE.cancellation
    if (cancels) sale.cancelled = true
    // Estos ajustes cambian el saldo: las solicitudes de enlace anteriores dejan de corresponder.
    if (cancels || isInvoiceCorrection(adjustment) || adjustment.type === ADJUSTMENT_TYPE.refund)
      revokePendingLinks(sale)
  }
  addLog(sale, `${adjustment.type} · ${status} · ${adjustment.evidence}`)
}
