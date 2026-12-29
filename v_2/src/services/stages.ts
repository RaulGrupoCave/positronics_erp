import { ADJUSTMENT_REJECTED, SALE_STAGE, stages, VISIT_ACTIVITIES } from '../data/constants'
import type { Attachment, Database, Sale } from '../types'
import { stamp } from '../utils/dates'
import { money, unique } from '../utils/format'
import { creditAdvanceError, financeGateError } from './finance'
import {
  addDoc,
  addLog,
  CANCELLED_MESSAGE,
  hasInvoice,
  isClosed,
  pendingAdjustments,
  renewDoc,
  saleBalance,
  saleCustomer,
} from './sales'

interface StageFileRule {
  label: string
  docPrefix: string
  /** Motivo del bloqueo si falta el adjunto; sin él, el adjunto es opcional. */
  missing?: string
}

/** Etapas que admiten adjuntos al completarse. */
export const stageFiles: Record<number, StageFileRule | undefined> = {
  [SALE_STAGE.purchaseInvoice]: {
    label: 'Factura(s) de compra',
    docPrefix: 'Factura compra',
    missing: 'Adjunta factura de compra o registra autorización de crédito.',
  },
  [SALE_STAGE.saleInvoice]: {
    label: 'Factura de venta (opcional; el comprobante se registra en «Facturación»)',
    docPrefix: 'Factura venta',
  },
  [SALE_STAGE.dispatch]: {
    label: 'Guía de envío',
    docPrefix: 'Guía',
    missing: 'Adjunta la guía de envío.',
  },
}

/** Lo que la persona registra en el formulario para completar la etapa. */
export interface AdvanceValues {
  note: string
  hasFiles: boolean
  /** Crédito del proveedor autorizado: la factura de compra queda pendiente. */
  credit: boolean
}

/** Requisito que le falta a la venta para salir de su etapa, sin contar el formulario; vacío si no falta ninguno. */
export function stageBlock(db: Database, sale: Sale): string {
  if (isClosed(sale)) return 'La operación ya está cerrada.'
  if (sale.cancelled) return CANCELLED_MESSAGE
  if (!saleCustomer(db, sale)) return 'Vincula una ficha de cliente completa antes de avanzar.'

  switch (sale.stage) {
    case SALE_STAGE.quote:
      if (!sale.versions.length || !sale.finance.accepted)
        return 'Guarda una cotización y registra la aceptación de su versión.'
      return creditAdvanceError(db, sale)
    case SALE_STAGE.purchaseCheck:
      return financeGateError(db, sale)
    case SALE_STAGE.saleInvoice:
      return (
        financeGateError(db, sale, true) ||
        (hasInvoice(sale) ? '' : 'Registra el comprobante de prueba en «Facturación» antes de pasar a despacho.')
      )
    case SALE_STAGE.dispatch:
      return financeGateError(db, sale, true)
    case SALE_STAGE.settlement:
      if (pendingAdjustments(sale).length) return 'Hay ajustes pendientes de decisión. Resuélvelos antes de cerrar.'
      return saleBalance(sale) > 0
        ? `Saldo pendiente: ${money(saleBalance(sale))}. Regístralo en «Pagos, crédito y facturación» para cerrar.`
        : ''
    default:
      return ''
  }
}

/** Motivo por el que no se puede completar la etapa; vacío si la venta puede avanzar. */
export function advanceError(db: Database, sale: Sale, { note, hasFiles, credit }: AdvanceValues): string {
  if (!note.trim()) return 'Registra una confirmación u observación de la etapa.'
  const block = stageBlock(db, sale)
  if (block) return block
  const missing = stageFiles[sale.stage]?.missing
  const creditAllowed = credit && sale.stage === SALE_STAGE.purchaseInvoice
  return missing && !hasFiles && !creditAllowed ? missing : ''
}

/** Documentos que el flujo genera al entrar en una etapa. */
function addStageDocuments(sale: Sale) {
  switch (sale.stage) {
    case SALE_STAGE.quote:
      addDoc(sale, 'Cotización')
      break
    case SALE_STAGE.order:
      // Si la cotización cambió, la venta vuelve a pasar por aquí y la orden debe reflejarlo.
      renewDoc(sale, 'Orden de compra')
      break
    case SALE_STAGE.supplierOrders: {
      const suppliers = unique(sale.lines.map((l) => l.supplier))
      const names = suppliers.length ? suppliers : ['Proveedor por asignar']
      names.forEach((name) => addDoc(sale, `Orden de pedido · ${name}`))
      break
    }
    case SALE_STAGE.dispatch:
      addDoc(sale, 'Orden de despacho')
      addDoc(sale, 'Nota de entrega sin precios')
      break
    case SALE_STAGE.closed:
      sale.closedAt = stamp()
      addDoc(sale, 'Liquidación final')
      break
  }
}

/** Completa la etapa y pasa a la siguiente. Antes debe comprobarse `advanceError`. */
export function advanceSale(sale: Sale, { note, credit }: AdvanceValues, attachments: Attachment[]) {
  const rule = stageFiles[sale.stage]
  if (rule)
    attachments.forEach(({ name, data }) =>
      addDoc(sale, `${rule.docPrefix} · ${name}`, 'Adjunto', { data, filename: name }),
    )
  if (credit && sale.stage === SALE_STAGE.purchaseInvoice) addDoc(sale, 'Autorización de crédito', 'Registro')
  sale.stage++
  addStageDocuments(sale)
  addLog(sale, `Etapa ${stages[sale.stage]} · ${note}`)
}

interface AutoStage {
  when: string
  note: string
  /** Hecho que debe existir cuando `stageBlock` no lo exige para el avance manual. */
  ready?: (sale: Sale) => boolean
}

/** Etapas que se completan solas y el motivo que queda en el historial. */
export const autoStages: Record<number, AutoStage | undefined> = {
  [SALE_STAGE.prospect]: {
    when: 'se registre una visita o reunión en «Comunicaciones»',
    note: 'se registró una visita o reunión',
    ready: (sale) => !!sale.activities?.some((a) => VISIT_ACTIVITIES.includes(a.type)),
  },
  [SALE_STAGE.quote]: {
    when: 'el cliente acepte la cotización',
    note: 'el cliente aceptó la cotización',
  },
  [SALE_STAGE.purchaseCheck]: {
    when: 'estén la aceptación del cliente, la validación de Compras y la aprobación financiera',
    note: 'están la aceptación del cliente, la validación de Compras y la aprobación financiera',
  },
  [SALE_STAGE.saleInvoice]: {
    when: 'estén el comprobante y el cobro que exige la forma de pago',
    note: 'están el comprobante y el cobro que exige la forma de pago',
  },
}

/**
 * Completa la etapa si es automática y no le falta nada. Se llama después de registrar un hecho en la venta.
 * Con un ajuste solicitado o confirmado decide una persona: una factura anulada, por ejemplo, deja el saldo en cero.
 */
export function autoAdvance(db: Database, sale: Sale) {
  const rule = autoStages[sale.stage]
  if (!rule || rule.ready?.(sale) === false) return
  if (sale.adjustments.some((a) => a.status !== ADJUSTMENT_REJECTED) || stageBlock(db, sale)) return
  advanceSale(sale, { note: `Avance automático: ${rule.note}.`, hasFiles: false, credit: false }, [])
}
