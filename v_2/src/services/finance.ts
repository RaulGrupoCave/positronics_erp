import { AGREEMENT_ACTIVE, APPROVED, PAYMENT_MODE, SALE_STAGE } from '../data/constants'
import type { Agreement, CreditReview, Customer, Database, Finance, Sale } from '../types'
import { iso, stamp } from '../utils/dates'
import { round, sum } from '../utils/format'
import { addLog, CANCELLED_MESSAGE, netPaid, saleBalance, saleCustomer } from './sales'

const CREDIT_MODES: string[] = [PAYMENT_MODE.credit, PAYMENT_MODE.agreement]

/** Una fecha vacía también se considera vencida. */
export const isExpired = (until?: string) => !until || until < iso()

const usesCredit = (s: Sale) =>
  !s.cancelled &&
  s.stage >= SALE_STAGE.order &&
  CREDIT_MODES.includes(s.finance.mode) &&
  s.finance.status === APPROVED

/** Saldos que ocupan el cupo del cliente. `exceptId` excluye la venta que se está reevaluando. */
export const creditExposure = (db: Database, customer: Customer, exceptId?: string) =>
  round(
    sum(
      db.sales.filter((s) => s.customerId === customer.id && s.id !== exceptId && usesCredit(s)),
      saleBalance,
    ),
  )

export const creditAvailable = (db: Database, customer: Customer, exceptId?: string) =>
  round(Math.max(0, (customer.credit?.limit ?? 0) - creditExposure(db, customer, exceptId)))

export const isCreditValid = (customer: Customer) =>
  customer.credit?.status === APPROVED && !isExpired(customer.credit.until)

/** Motivo por el que no se puede guardar la evaluación de crédito; vacío si es válida. */
export function creditError(db: Database, customer: Customer, review: Omit<CreditReview, 'at'>): string {
  if (!review.note) return 'Registra el motivo o las condiciones de la evaluación.'
  if (!(review.limit >= 0) || !(review.days >= 0)) return 'El cupo y el plazo no pueden ser negativos.'
  if (review.status !== APPROVED) return ''
  if (!review.limit || !review.days || isExpired(review.until)) return 'Define cupo, plazo y vigencia válidos.'
  if (review.limit < creditExposure(db, customer))
    return 'No puedes reducir el cupo por debajo de la exposición vigente.'
  return ''
}

/** Reemplaza la evaluación vigente y la añade al historial. */
export function addCreditReview(customer: Customer, values: Omit<CreditReview, 'at'>) {
  const review = { ...values, at: stamp() }
  customer.credit = { ...review, history: [...(customer.credit?.history ?? []), review] }
}

/** Motivo por el que no se puede guardar el convenio; vacío si es válido. */
export function agreementError(a: Agreement): string {
  if (!a.company) return 'Selecciona la empresa patrocinadora.'
  if (!a.name || !a.type || !a.status || !a.until || !a.owner || !a.document || !a.terms)
    return 'Completa todos los datos obligatorios del convenio.'
  if (a.status === AGREEMENT_ACTIVE && isExpired(a.until)) return 'Define una vigencia futura para activar el convenio.'
  return ''
}

export const isAgreementValid = (a?: Agreement) => a?.status === AGREEMENT_ACTIVE && !isExpired(a.until)

/** Motivo por el que no se pueden guardar las condiciones de la venta; vacío si son válidas. */
export function financeError(db: Database, sale: Sale, finance: Finance): string {
  if (sale.cancelled) return CANCELLED_MESSAGE
  const customer = saleCustomer(db, sale)
  if (!customer) return 'Primero vincula una ficha de cliente completa.'
  if (!finance.note) return 'Registra las condiciones y la evidencia de la autorización.'
  if (finance.status !== APPROVED) return ''

  switch (finance.mode) {
    case PAYMENT_MODE.credit:
      if (!isCreditValid(customer)) return 'El cliente no tiene un crédito aprobado y vigente.'
      if (saleBalance(sale) > creditAvailable(db, customer, sale.id))
        return 'El saldo de la venta supera el cupo disponible del cliente.'
      return ''
    case PAYMENT_MODE.agreement:
      return isAgreementValid(db.agreements.find((a) => a.id === finance.agreement)) && finance.payer
        ? ''
        : 'Selecciona un convenio activo y vigente, e indica el responsable de pago.'
    case PAYMENT_MODE.advance: {
      const advance = finance.advance ?? 0
      return finance.due && advance > 0 && advance <= sale.amount
        ? ''
        : 'Define el vencimiento y un anticipo mayor que cero que no supere la venta.'
    }
    default:
      return ''
  }
}

/** Guarda las condiciones. En un crédito aprobado sin vencimiento, usa hoy más el plazo del cliente. */
export function applyFinance(sale: Sale, finance: Finance, customer?: Customer) {
  const needsDue = finance.mode === PAYMENT_MODE.credit && finance.status === APPROVED && !finance.due
  sale.finance = {
    ...finance,
    due: needsDue && customer?.credit ? iso(customer.credit.days) : finance.due,
    at: stamp(),
  }
  addLog(sale, `Condiciones financieras actualizadas · ${finance.status} · ${finance.mode}`)
}

/**
 * Validación común antes de cobrar, facturar o despachar: motivo del bloqueo, o vacío si puede continuar.
 * `dispatch` añade el control de cobro previo al despacho.
 */
export function financeGateError(db: Database, sale: Sale, dispatch = false): string {
  if (sale.cancelled) return CANCELLED_MESSAGE
  const { mode, status, supply, accepted, validUntil, agreement, payer, due, advance = 0 } = sale.finance
  const customer = saleCustomer(db, sale)
  if (!customer) return 'Vincula una ficha de cliente completa.'
  if (!(sale.amount > 0)) return 'Registra un valor de venta válido.'
  if (!supply || !accepted || status !== APPROVED)
    return 'Faltan la aceptación del cliente, la validación de Compras o la aprobación financiera.'
  if (validUntil && isExpired(validUntil) && sale.stage < SALE_STAGE.supplierOrders)
    return 'La cotización está vencida.'

  switch (mode) {
    case PAYMENT_MODE.credit: {
      // Desde la etapa 4 el saldo de la venta ya forma parte de la exposición.
      const exceeded =
        sale.stage >= SALE_STAGE.order
          ? creditExposure(db, customer) > (customer.credit?.limit ?? 0)
          : saleBalance(sale) > creditAvailable(db, customer)
      return !isCreditValid(customer) || exceeded ? 'El crédito no está vigente o supera el cupo.' : ''
    }
    case PAYMENT_MODE.agreement:
      return isAgreementValid(db.agreements.find((a) => a.id === agreement)) && payer
        ? ''
        : 'Vincula un convenio vigente y registra el responsable de pago.'
    case PAYMENT_MODE.advance:
      if (!due || !(advance > 0) || advance > sale.amount) return 'Define el anticipo y el vencimiento aprobados.'
      return dispatch && netPaid(sale) < advance ? 'Confirma el anticipo autorizado antes del despacho.' : ''
    default:
      return dispatch && saleBalance(sale) > 0 ? 'Confirma el cobro total antes del despacho.' : ''
  }
}

/**
 * Una cotización aprobada aún no ocupa cupo: al pasar a orden se comprueba de nuevo,
 * por si otra venta lo consumió mientras tanto.
 */
export function creditAdvanceError(db: Database, sale: Sale): string {
  const { mode, status } = sale.finance
  if (sale.stage !== SALE_STAGE.quote || mode !== PAYMENT_MODE.credit || status !== APPROVED) return ''
  const customer = db.customers.find((c) => c.id === sale.customerId)
  return customer && saleBalance(sale) <= creditAvailable(db, customer, sale.id)
    ? ''
    : 'El cupo disponible ha cambiado. Revisa la aprobación de crédito.'
}
