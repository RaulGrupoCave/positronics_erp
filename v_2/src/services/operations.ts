import {
  adjustmentDecisions,
  adjustmentTypes,
  activityTypes,
  agreementStatuses,
  agreementTypes,
  billingOptions,
  channels,
  COMPANY,
  creditStatuses,
  customerKinds,
  financeStatuses,
  linkPurposes,
  paymentMethods,
  paymentModes,
  SALE_STAGE,
  UNASSIGNED_SUPPLIER,
} from '../data/constants'
import { ROLE } from '../data/users'
import type { Agreement, Attachment, Customer, Database, Finance, Sale, SaleLine, User } from '../types'
import { dateLabel, iso } from '../utils/dates'
import { MAX_FILE_SIZE } from '../utils/files'
import { round } from '../utils/format'
import { requestAdjustment, requestError, reviewAdjustment, reviewError } from './adjustments'
import { customerError, customerFrom, isDuplicate } from './customers'
import { addCreditReview, agreementError, applyFinance, creditError, financeError } from './finance'
import { addPayment, addPaymentLink, invoiceError, linkError, paymentError, registerInvoice, revokeLink } from './payments'
import {
  canSeeCosts,
  hasRole,
  need,
  needAdjustmentDecision,
  needFinanceChange,
  needOwnSale,
  needSale,
  needStage,
  statusAfterChange,
} from './permissions'
import { addQuoteVersion, decideQuote, decisionError, quoteDecisions, quoteError, quoteTotals, reviseError } from './quotes'
import {
  addDoc,
  addLog,
  canChangeCustomer,
  INVOICE_ATTACHED,
  INVOICE_REQUESTED,
  isActive,
  newSaleRecords,
  saleCustomer,
  setCustomer,
} from './sales'
import { advanceError, advanceSale, autoAdvance, stageFiles } from './stages'
import { assignableReps, salesReps } from './users'

/**
 * Todo lo que se puede hacer con ventas, clientes y convenios. Es la única forma de cambiarlos:
 * la demostración aplica estas reglas en el navegador y, con cuentas reales, las aplica el servidor,
 * que no confía en nada de lo que recibe.
 */

export interface QuoteLineInput {
  sku: string
  name: string
  price: number
  qty: number
}

export interface Operation {
  type: OperationType
  /** Venta, cliente o convenio. Al crearlo lo propone la pantalla, para no registrarlo dos veces. */
  id: string
  /** Versión que se estaba editando; el servidor rechaza el cambio si otra persona guardó después. */
  rev?: number
  /** Valores tal como se escriben en el formulario. */
  values: Record<string, string>
  lines?: QuoteLineInput[]
  files?: Attachment[]
}

interface Context {
  db: Database
  user: User
  op: Operation
  /** Texto de un campo, sin espacios sobrantes; vacío si no se envió. */
  get: (key: string) => string
  /** Importe con dos decimales; no numérico si el texto no es un número. */
  amount: (key: string) => number
}
/** Modifica los datos y devuelve el motivo si no se puede; en ese caso los cambios se descartan. */
type Handler = (context: Context) => string

const INVALID = 'Hay un dato no válido en el formulario. Revísalo e inténtalo de nuevo.'
const REPEATED = 'Este registro ya se guardó. Búscalo en la lista antes de crearlo de nuevo.'
const MISSING = 'Este registro ya no existe.'

/** Etapas en las que puede empezar una venta. */
export const entryStages = [
  { stage: SALE_STAGE.prospect, label: 'Prospección', prefix: 'PRO' },
  { stage: SALE_STAGE.visits, label: 'Visitas y reuniones', prefix: 'PRO' },
  { stage: SALE_STAGE.quote, label: 'Cotización', prefix: 'COT' },
  { stage: SALE_STAGE.order, label: 'Orden de compra confirmada', prefix: 'OC' },
]

const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
const isOptionalDate = (value: string) => !value || isDate(value)
const isNewId = (id: string, prefix: string) => new RegExp(`^${prefix}-[A-Z0-9-]{3,40}$`).test(id)

/** Operación sobre una venta existente: primero el permiso y después la regla. */
const onSale =
  (roles: string[], run: (sale: Sale, context: Context) => string): Handler =>
  (context) => {
    const { db, user, op } = context
    const sale = db.sales.find((s) => s.id === op.id)
    if (!sale) return MISSING
    return needSale(op.id, ...roles)(db, user) || run(sale, context)
  }

const blankSale = (id: string, customer: Customer, channel: string, owner: string, stage: number): Sale => ({
  id,
  client: customer.name,
  channel,
  owner,
  stage,
  amount: 0,
  cost: 0,
  paid: 0,
  docs: [],
  created: iso(),
  lines: [],
  log: [],
  ...newSaleRecords(),
})

const completeCustomer = (db: Database, id: string) => db.customers.find((c) => c.id === id && !customerError(c))

const newSale: Handler = ({ db, user, op, get, amount }) => {
  const denied = needOwnSale(get('owner'))(db, user)
  if (denied) return denied
  const customer = completeCustomer(db, get('customerId'))
  if (!customer) return 'Registra o selecciona un cliente completo.'
  if (!assignableReps(db, user, customer.owner).includes(get('owner'))) return 'Selecciona un asesor activo.'
  const entry = entryStages.find((s) => String(s.stage) === get('entry'))
  const cost = canSeeCosts(user) ? amount('cost') || 0 : 0
  if (!entry || !isNewId(op.id, entry.prefix) || !channels.includes(get('channel'))) return INVALID
  if (!(amount('amount') >= 0) || cost < 0 || !isOptionalDate(get('targetDate'))) return INVALID
  if (db.sales.some((s) => s.id === op.id)) return REPEATED

  const sale: Sale = {
    ...blankSale(op.id, customer, get('channel'), get('owner'), entry.stage),
    amount: amount('amount'),
    cost,
    targetDate: get('targetDate'),
  }
  setCustomer(sale, customer)
  if (entry.stage === SALE_STAGE.order) addDoc(sale, 'Orden de compra')
  if (get('note')) addLog(sale, get('note'))
  db.sales.unshift(sale)
  return ''
}

/** El costo y el proveedor no se aceptan de la pantalla: se conservan los que ya tenía la venta. */
function quoteLines(inputs: QuoteLineInput[], sale?: Sale): SaleLine[] {
  const known = [...(sale?.lines ?? [])]
  return inputs.map(({ sku, name, price, qty }) => {
    const index = known.findIndex((l) => l.sku === sku && l.name === name)
    const [old] = index < 0 ? [] : known.splice(index, 1)
    const base = old ?? { sku, name, supplier: UNASSIGNED_SUPPLIER, cost: 0, shipping: 0, costPending: true }
    return { ...base, price, qty }
  })
}

const saveQuote: Handler = ({ db, user, op, get }) => {
  const revising = !!get('revise')
  const current = db.sales.find((s) => s.id === op.id)
  const denied =
    needOwnSale(get('owner'))(db, user) || (current && revising ? needSale(op.id, ROLE.sales)(db, user) : '')
  if (denied) return denied
  if (revising && !current) return MISSING
  if (!revising && current) return REPEATED
  if (!revising && !isNewId(op.id, 'COT')) return INVALID

  const customer = completeCustomer(db, get('customerId'))
  const inputs = op.lines ?? []
  if (inputs.some((l) => !l.name || !(l.price >= 0) || !Number.isInteger(l.qty) || l.qty < 1)) return INVALID
  const amounts = { discount: get('discount'), shipping: get('shipping'), rate: get('rate') }
  if (Object.values(amounts).some((value) => !Number.isFinite(Number(value)))) return INVALID
  if (!channels.includes(get('channel'))) return INVALID
  const lines = quoteLines(inputs, current)
  const problem =
    quoteError(customer, lines, quoteTotals({ lines, ...amounts })) || (current ? reviseError(current) : '')
  if (!customer || problem) return problem
  if (!assignableReps(db, user, current?.owner ?? customer.owner).includes(get('owner')))
    return 'Selecciona un asesor activo.'

  const sale = current ?? blankSale(op.id, customer, get('channel'), get('owner'), SALE_STAGE.quote)
  if (!current) db.sales.unshift(sale)
  addQuoteVersion(sale, customer, {
    reviseId: '',
    taxId: customer.taxId,
    customerId: customer.id,
    owner: get('owner'),
    channel: get('channel'),
    lines,
    ...amounts,
  })
  return ''
}

const linkCustomer = (db: Database, sale: Sale, customer: Customer) => {
  setCustomer(sale, customer)
  addLog(sale, 'Ficha de cliente vinculada.')
  // La ficha puede ser lo único que faltaba para completar la etapa.
  autoAdvance(db, sale)
}

const saveCustomer: Handler = ({ db, user, op, get }) => {
  const denied = need(ROLE.sales)(db, user)
  if (denied) return denied
  const old = db.customers.find((c) => c.id === op.id)
  if (get('create') && old) return REPEATED
  if (!get('create') && !old) return MISSING
  if (!old && !isNewId(op.id, 'CLI')) return INVALID

  const next = { ...customerFrom(op.values, old), id: op.id }
  const problem = customerError(next)
  if (problem) return problem
  if (!customerKinds.includes(next.kind) || !salesReps(db, old?.owner).includes(next.owner)) return INVALID
  if (isDuplicate(db, next)) return 'Ya existe un cliente con esta identificación.'

  const sale = db.sales.find((s) => s.id === get('saleId'))
  const notLinkable = sale ? needSale(sale.id, ROLE.sales)(db, user) : ''
  if (notLinkable) return notLinkable
  if (old) db.customers = db.customers.map((c) => (c.id === next.id ? next : c))
  else db.customers.unshift(next)
  // El comprador de un comprobante registrado no cambia: en ese caso solo se guarda la ficha.
  if (sale && canChangeCustomer(sale)) linkCustomer(db, sale, next)
  return ''
}

const saveCredit: Handler = ({ db, user, op, get, amount }) => {
  const denied = need(ROLE.finance)(db, user)
  if (denied) return denied
  const customer = db.customers.find((c) => c.id === op.id)
  if (!customer) return MISSING
  const review = {
    status: get('status'),
    limit: amount('limit'),
    days: Number(get('days')),
    until: get('until'),
    note: get('note'),
  }
  if (!creditStatuses.includes(review.status) || !Number.isInteger(review.days) || !isOptionalDate(review.until))
    return INVALID
  const problem = creditError(db, customer, review)
  if (!problem) addCreditReview(customer, review)
  return problem
}

const saveAgreement: Handler = ({ db, user, op, get }) => {
  const denied = need(ROLE.finance)(db, user)
  if (denied) return denied
  const exists = db.agreements.some((a) => a.id === op.id)
  if (get('create') && exists) return REPEATED
  if (!get('create') && !exists) return MISSING
  if (!exists && !isNewId(op.id, 'CON')) return INVALID
  const next: Agreement = {
    id: op.id,
    name: get('name'),
    company: get('company'),
    type: get('type'),
    status: get('status'),
    until: get('until'),
    owner: get('owner'),
    document: get('document'),
    terms: get('terms'),
    rules: get('rules'),
  }
  const problem = agreementError(next)
  if (problem) return problem
  if (!agreementTypes.includes(next.type) || !agreementStatuses.includes(next.status) || !isDate(next.until))
    return INVALID
  if (!db.customers.some((c) => c.id === next.company && c.kind === COMPANY))
    return 'Selecciona la empresa patrocinadora.'
  if (exists) db.agreements = db.agreements.map((a) => (a.id === next.id ? next : a))
  else db.agreements.unshift(next)
  return ''
}

/** Cada área cambia solo su parte; lo que no le corresponde conserva su valor. */
const saveFinance = onSale([ROLE.sales, ROLE.purchases, ROLE.finance], (sale, { db, user, get, amount }) => {
  const before = sale.finance
  const sells = hasRole(user, ROLE.sales)
  const approves = hasRole(user, ROLE.finance)
  const terms: Partial<Finance> =
    sells || approves
      ? {
          mode: get('mode'),
          billing: get('billing'),
          agreement: get('agreement'),
          beneficiary: get('beneficiary'),
          payer: get('payer'),
          advance: amount('advance') || 0,
          due: get('due'),
          validUntil: get('validUntil'),
        }
      : {}
  const next: Finance = {
    ...before,
    ...terms,
    status: approves ? get('status') : before.status,
    note: get('note'),
    supply: hasRole(user, ROLE.purchases) ? !!get('supply') : !!before.supply,
    accepted: sells ? !!get('accepted') : !!before.accepted,
  }
  next.status = statusAfterChange(user, before, next)
  if (!paymentModes.includes(next.mode) || !billingOptions.includes(next.billing)) return INVALID
  if (!financeStatuses.includes(next.status) || (next.advance ?? 0) < 0) return INVALID
  if (!isOptionalDate(next.due ?? '') || !isOptionalDate(next.validUntil ?? '')) return INVALID
  const problem = needFinanceChange(sale.id, next)(db, user) || financeError(db, sale, next)
  if (problem) return problem
  applyFinance(sale, next, saleCustomer(db, sale))
  autoAdvance(db, sale)
  return ''
})

const decide = onSale([ROLE.sales], (sale, { db, get }) => {
  if (!quoteDecisions.includes(get('decision'))) return INVALID
  if (String(sale.versions.at(-1)?.number) !== get('version'))
    return 'La cotización tiene una versión más reciente. Ábrela de nuevo antes de registrar la respuesta.'
  const problem = decisionError(sale) || (get('evidence') ? '' : 'Registra la evidencia de la respuesta del cliente.')
  if (problem) return problem
  decideQuote(sale, get('decision'), get('evidence'))
  autoAdvance(db, sale)
  return ''
})

const requestLink = onSale([ROLE.sales, ROLE.finance], (sale, { db, get, amount }) => {
  const link = { purpose: get('purpose'), amount: amount('amount'), until: get('until') }
  if (!linkPurposes.includes(link.purpose) || !isDate(link.until)) return INVALID
  const problem = linkError(db, sale, link)
  if (!problem) addPaymentLink(sale, link)
  return problem
})

const registerPayment = onSale([ROLE.finance], (sale, { db, get, amount }) => {
  const payment = { method: get('method'), reference: get('reference'), amount: amount('amount'), date: get('date') }
  if (!paymentMethods.includes(payment.method) || !isOptionalDate(payment.date)) return INVALID
  const problem = paymentError(db, sale, payment)
  if (problem) return problem
  addPayment(sale, payment)
  autoAdvance(db, sale)
  return ''
})

const saveInvoice = onSale([ROLE.finance], (sale, { db, op, get }) => {
  const values = { status: get('status'), reference: get('reference') }
  if (![INVOICE_REQUESTED, INVOICE_ATTACHED].includes(values.status)) return INVALID
  const file = values.status === INVOICE_ATTACHED ? op.files?.[0] : undefined
  const problem = invoiceError(db, sale, values, file?.name)
  if (problem) return problem
  registerInvoice(db, sale, values, file)
  autoAdvance(db, sale)
  return ''
})

const requestSaleAdjustment = onSale([ROLE.sales, ROLE.finance], (sale, { get, amount }) => {
  const values = { type: get('type'), amount: amount('amount'), reason: get('reason') }
  const problem = requestError(sale, values)
  if (problem) return problem
  if (!adjustmentTypes.includes(values.type)) return INVALID
  requestAdjustment(sale, values)
  return ''
})

const reviewSaleAdjustment = onSale([ROLE.finance], (sale, { db, user, get }) => {
  const id = get('adjustmentId')
  const decision = { status: get('status'), evidence: get('evidence') }
  if (!adjustmentDecisions.includes(decision.status)) return INVALID
  const problem = needAdjustmentDecision(sale.id, id)(db, user) || reviewError(sale, id, decision)
  if (!problem) reviewAdjustment(sale, id, decision)
  return problem
})

const planSale = onSale([ROLE.sales], (sale, { get }) => {
  const targetDate = get('targetDate')
  if (!isActive(sale) || !isOptionalDate(targetDate)) return INVALID
  sale.targetDate = targetDate
  addLog(sale, targetDate ? `Fecha objetivo: ${dateLabel(targetDate)}` : 'Fecha objetivo eliminada.')
  return ''
})

const addActivity = onSale([], (sale, { db, get }) => {
  const [type, next, note] = [get('activity'), get('nextDate'), get('note')]
  if (!note) return 'Escribe el resultado o comentario de la actividad.'
  if (!activityTypes.includes(type) || !isOptionalDate(next)) return INVALID
  sale.activities = [...(sale.activities ?? []), { type, at: iso(), next, note }]
  addLog(sale, `${type} · ${note}${next ? ` · Próxima acción ${dateLabel(next)}` : ''}`)
  autoAdvance(db, sale)
  return ''
})

const advance = onSale([], (sale, { db, user, op, get }) => {
  const denied = needStage(sale.id)(db, user)
  if (denied) return denied
  if (String(sale.stage) !== get('stage')) return 'La operación ya cambió de etapa.'
  const files = stageFiles[sale.stage] ? (op.files ?? []) : []
  const values = { note: get('note'), credit: !!get('credit'), hasFiles: files.length > 0 }
  const problem = advanceError(db, sale, values)
  if (problem) return problem
  advanceSale(sale, values, files)
  autoAdvance(db, sale)
  return ''
})

const revoke = onSale([ROLE.sales, ROLE.finance], (sale, { get }) => {
  revokeLink(sale, get('linkId'))
  return ''
})

const link = onSale([ROLE.sales], (sale, { db, get }) => {
  const customer = completeCustomer(db, get('customerId'))
  if (!customer) return 'Selecciona una ficha completa.'
  if (!canChangeCustomer(sale)) return 'No puede reemplazarse el comprador de un comprobante registrado.'
  linkCustomer(db, sale, customer)
  return ''
})

const handlers = {
  'sale-new': newSale,
  'sale-quote': saveQuote,
  'sale-decision': decide,
  'sale-customer': link,
  'sale-finance': saveFinance,
  'sale-link': requestLink,
  'sale-link-revoke': revoke,
  'sale-payment': registerPayment,
  'sale-invoice': saveInvoice,
  'sale-adjustment': requestSaleAdjustment,
  'sale-adjustment-review': reviewSaleAdjustment,
  'sale-plan': planSale,
  'sale-activity': addActivity,
  'sale-advance': advance,
  'customer-save': saveCustomer,
  'customer-credit': saveCredit,
  'agreement-save': saveAgreement,
} satisfies Record<string, Handler>

export type OperationType = keyof typeof handlers

/** Comprueba permisos y reglas y modifica `db`, que debe ser una copia. Devuelve el motivo si no se puede. */
export function applyOperation(db: Database, user: User, op: Operation): string {
  const get = (key: string) => (Object.hasOwn(op.values, key) ? op.values[key].trim() : '')
  return handlers[op.type]({ db, user, op, get, amount: (key) => round(Number(get(key))) })
}

const MAX_TEXT = 5000
const MAX_FIELDS = 60
const MAX_LINES = 300
/** Un archivo codificado en texto ocupa un tercio más; el margen cubre su encabezado. */
const MAX_FILE_TEXT = Math.ceil((MAX_FILE_SIZE * 4) / 3) + 300
const FILE_NAME = /\.(pdf|jpe?g|png|xml)$/i
const FILE_DATA = /^data:[^,]{0,200};base64,[A-Za-z0-9+/]+=*$/

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)
/** La base de datos no admite el carácter nulo. */
const clean = (value: string) => value.replaceAll('\0', '').slice(0, MAX_TEXT)

/** Lee una petición recibida por el servidor; nulo si no tiene la forma esperada. */
export function parseOperation(body: Record<string, unknown>): Operation | null {
  const { type, id, rev, values, lines = [], files = [] } = body
  if (typeof type !== 'string' || !Object.hasOwn(handlers, type)) return null
  if (typeof id !== 'string' || !id || id.length > 80 || !isRecord(values)) return null
  if (rev !== undefined && !Number.isInteger(rev)) return null
  if (!Array.isArray(lines) || lines.length > MAX_LINES || !Array.isArray(files)) return null
  const entries = Object.entries(values)
  if (entries.length > MAX_FIELDS || entries.some(([, value]) => typeof value !== 'string')) return null

  const quoted: QuoteLineInput[] = []
  for (const line of lines) {
    if (!isRecord(line) || typeof line.sku !== 'string' || typeof line.name !== 'string') return null
    const { price, qty } = line
    if (typeof price !== 'number' || typeof qty !== 'number') return null
    if (!Number.isFinite(price) || !Number.isFinite(qty)) return null
    quoted.push({ sku: clean(line.sku), name: clean(line.name), price, qty })
  }
  const attached: Attachment[] = []
  for (const file of files) {
    if (!isRecord(file) || typeof file.name !== 'string' || typeof file.data !== 'string') return null
    if (!FILE_NAME.test(file.name) || file.name.length > 200) return null
    if (file.data.length > MAX_FILE_TEXT || !FILE_DATA.test(file.data)) return null
    attached.push({ name: clean(file.name), data: file.data })
  }
  return {
    type: type as OperationType,
    id: clean(id),
    rev: rev as number | undefined,
    values: Object.fromEntries(entries.map(([key, value]) => [key, clean(String(value))])),
    lines: quoted,
    files: attached,
  }
}
