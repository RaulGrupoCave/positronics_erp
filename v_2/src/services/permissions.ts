import {
  ADJUSTMENT_REQUESTED,
  APPROVED,
  financeStatuses,
  REQ_STAGE,
  SALE_STAGE,
  stageRoles,
} from '../data/constants'
import { ROLE, roleAreas } from '../data/users'
import type { Database, Finance, Overlay, Requirement, Sale, SaleDoc, User, ViewId } from '../types'

/**
 * Permisos de cada rol. En ventas, clientes y convenios los comprueba también el servidor. En el resto
 * de los datos, y en toda la demostración, solo ordenan la pantalla: están en el navegador.
 */

/** Motivo por el que el usuario no puede hacer algo; vacío si puede. */
export type Guard = (db: Database, user: User) => string

const PENDING = financeStatuses[0]
const OPERATIVE_ROLES: string[] = [
  ROLE.sales,
  ROLE.marketing,
  ROLE.purchases,
  ROLE.warehouse,
  ROLE.finance,
  ROLE.technology,
]

export const isCoordinator = (user: User) => user.role === ROLE.coordinator

/** Coordinación General dirige todas las áreas; un gerente, solo la suya. */
export const managesArea = (user: User, area: string) =>
  isCoordinator(user) || (user.role === ROLE.manager && user.department === area)

/** Roles operativos que puede ejercer: el propio, los de su área si es gerente, o todos en Coordinación. */
function rolesOf(user: User): string[] {
  if (isCoordinator(user)) return OPERATIVE_ROLES
  if (user.role === ROLE.manager) return OPERATIVE_ROLES.filter((role) => roleAreas[role] === user.department)
  return [user.role]
}

export const hasRole = (user: User, ...roles: string[]) => rolesOf(user).some((role) => roles.includes(role))

const roleError = (user: User, roles: string[]) =>
  hasRole(user, ...roles) ? '' : `Tu rol no permite esta acción. Corresponde a ${roles.join(' o ')}.`

export const anyone: Guard = () => ''
export const need =
  (...roles: string[]): Guard =>
  (_db, user) =>
    roleError(user, roles)
export const needCoordinator: Guard = (_db, user) =>
  isCoordinator(user) ? '' : 'Tu rol no permite esta acción. Corresponde a Coordinación General.'

// ---------------------------------------------------------------- Qué se ve

/** Un asesor trabaja solo con sus ventas; su gerente ve las de todos. */
export const seesOnlyOwnSales = (user: User) => user.role === ROLE.sales

export function canSeeSale(user: User, sale: Sale): boolean {
  if (seesOnlyOwnSales(user)) return sale.owner === user.name
  if (user.role === ROLE.warehouse) return sale.stage >= SALE_STAGE.dispatch
  return hasRole(user, ROLE.sales, ROLE.purchases, ROLE.finance)
}

/** Costos de compra, costos de envío y márgenes. */
export const canSeeCosts = (user: User) =>
  hasRole(user, ROLE.purchases, ROLE.finance) || managesArea(user, roleAreas[ROLE.sales])

export const canSeePrices = (user: User) => user.role !== ROLE.warehouse

const COST_DOCS = /orden de pedido|factura compra|autorización de crédito/i
const WAREHOUSE_DOCS = /despacho|nota de entrega|guía/i

export function canSeeDoc(user: User, doc: SaleDoc): boolean {
  if (!canSeePrices(user)) return WAREHOUSE_DOCS.test(doc.name)
  return canSeeCosts(user) || !COST_DOCS.test(doc.name)
}

/** Copia para mostrar en pantalla, solo con las ventas que corresponden al usuario. */
export const visibleData = (db: Database, user: User): Database => ({
  ...db,
  sales: db.sales.filter((s) => canSeeSale(user, s)),
})

const { sales, marketing, purchases, warehouse, finance, technology } = ROLE

/** Roles que abren cada pantalla. Las que no figuran son comunes a todos. */
const viewRoles: Partial<Record<ViewId, string[]>> = {
  crm: [sales],
  customers: [sales, finance],
  corporate: [sales, finance],
  quote: [sales],
  orders: [sales, purchases, finance],
  links: [sales, finance],
  agreements: [sales, finance],
  after: [sales],
  commissions: [sales, finance],
  marketing: [marketing],
  cronopost: [marketing],
  campaigns: [marketing],
  products: OPERATIVE_ROLES,
  catalogUpdates: [purchases],
  suppliers: [purchases],
  purchases: [purchases],
  warehouse: [warehouse],
  dispatch: [warehouse],
  finance: [finance],
  credits: [finance],
  financialApprovals: [finance],
  receivables: [finance],
  payables: [finance],
  treasury: [finance],
  conciliation: [finance],
  adjustments: [finance],
  returns: [finance],
  profit: [finance],
  technology: [technology],
  ecommerce: [technology],
  integrations: [technology],
  support: [technology],
  documents: [sales, purchases, warehouse, finance],
}

export function canOpenView(user: User, view: ViewId): boolean {
  if (view === 'roles' || view === 'settings') return isCoordinator(user)
  if (view === 'team') return isCoordinator(user) || user.role === ROLE.manager
  const roles = viewRoles[view]
  return !roles || hasRole(user, ...roles)
}

// ------------------------------------------------------------ Qué se hace

/** La venta debe ser visible para el usuario y, si se indican, tener uno de los roles. */
export const needSale =
  (saleId: string, ...roles: string[]): Guard =>
  (db, user) => {
    const sale = db.sales.find((s) => s.id === saleId)
    if (sale && !canSeeSale(user, sale)) return 'Esta operación no está entre las que puede ver tu rol.'
    return roles.length ? roleError(user, roles) : ''
  }

/** Quien solo ve sus ventas no puede registrarlas a nombre de otro asesor. */
export const needOwnSale =
  (owner: string): Guard =>
  (_db, user) =>
    roleError(user, [ROLE.sales]) ||
    (seesOnlyOwnSales(user) && owner !== user.name ? 'Solo puedes registrar ventas a tu nombre.' : '')

export const needStage =
  (saleId: string): Guard =>
  (db, user) => {
    const sale = db.sales.find((s) => s.id === saleId)
    return needSale(saleId)(db, user) || (sale ? roleError(user, [stageRoles[sale.stage]]) : '')
  }

const OWN_REQUEST = 'No puedes aprobar lo que tú solicitaste. Debe hacerlo otra persona.'

export const needAdjustmentDecision =
  (saleId: string, id: string): Guard =>
  (db, user) => {
    const adjustment = db.sales.find((s) => s.id === saleId)?.adjustments.find((a) => a.id === id)
    if (adjustment && adjustment.status !== ADJUSTMENT_REQUESTED) return 'Esta solicitud ya tiene una decisión registrada.'
    return needSale(saleId, ROLE.finance)(db, user) || (adjustment?.requestedBy === user.id ? OWN_REQUEST : '')
  }

const TERMS = [
  'mode',
  'billing',
  'agreement',
  'beneficiary',
  'payer',
  'advance',
  'due',
  'validUntil',
] as const satisfies (keyof Finance)[]

const termsChanged = (before: Finance, after: Finance) =>
  TERMS.some((key) => String(before[key] || '') !== String(after[key] || ''))

/** Si alguien ajeno a Financiero cambia las condiciones, hay que aprobarlas de nuevo. */
export const statusAfterChange = (user: User, before: Finance, after: Finance) =>
  hasRole(user, ROLE.finance) ? after.status : termsChanged(before, after) ? PENDING : before.status

/** Cada área cambia solo su parte: condiciones, disponibilidad, aceptación del cliente o aprobación. */
export const needFinanceChange =
  (saleId: string, next: Finance): Guard =>
  (db, user) => {
    const sale = db.sales.find((s) => s.id === saleId)
    if (!sale) return ''
    const before = sale.finance
    const changed = termsChanged(before, next)
    return (
      needSale(saleId, ROLE.sales, ROLE.purchases, ROLE.finance)(db, user) ||
      (changed ? roleError(user, [ROLE.sales, ROLE.finance]) : '') ||
      (!!before.supply !== !!next.supply ? roleError(user, [ROLE.purchases]) : '') ||
      (!!before.accepted !== !!next.accepted ? roleError(user, [ROLE.sales]) : '') ||
      (next.status !== statusAfterChange(user, before, next) ? roleError(user, [ROLE.finance]) : '') ||
      (next.status === APPROVED && (changed || before.status !== APPROVED) && sale.versions.at(-1)?.by === user.id
        ? 'No puedes aprobar las condiciones de una cotización que tú guardaste. Debe hacerlo otra persona.'
        : '')
    )
  }

/** Primera aprobación: gerencia de Marketing. Segunda: Coordinación General. Nunca la misma persona. */
export const needPostApproval =
  (postId: string): Guard =>
  (db, user) => {
    const post = db.posts.find((p) => p.id === postId)
    if (!post) return ''
    const area = roleAreas[ROLE.marketing]
    if (post.state === 0 && !managesArea(user, area)) return 'Esta aprobación corresponde a la gerencia de Marketing.'
    if (post.state > 0 && !isCoordinator(user)) return 'Esta aprobación corresponde a Coordinación General.'
    if (post.createdBy === user.id) return OWN_REQUEST
    return post.approvedBy?.includes(user.id) ? 'La segunda aprobación debe hacerla otra persona.' : ''
  }

const isRequester = (r: Requirement, user: User) => r.createdBy === user.id
const belongs = (r: Requirement, user: User) => user.department === r.to || user.department === r.from

export const needRequestComment =
  (id: string): Guard =>
  (db, user) => {
    const r = db.requests.find((item) => item.id === id)
    return !r || isCoordinator(user) || belongs(r, user) || r.owner === user.name || isRequester(r, user)
      ? ''
      : 'Solo participan las áreas solicitante y destinataria.'
  }

export const needRequestAdvance =
  (id: string): Guard =>
  (db, user) => {
    const r = db.requests.find((item) => item.id === id)
    if (!r) return ''
    const manages = managesArea(user, r.to)
    const managerOnly = `Este paso corresponde a la gerencia de ${r.to}.`
    switch (r.stage) {
      case REQ_STAGE.approval:
      case REQ_STAGE.finalApproval:
        return !manages ? managerOnly : isRequester(r, user) ? OWN_REQUEST : ''
      case REQ_STAGE.assignment:
        return manages ? '' : managerOnly
      case REQ_STAGE.execution:
        return manages || user.department === r.to || r.owner === user.name
          ? ''
          : `Este paso corresponde al área de ${r.to}.`
      case REQ_STAGE.review:
        if (r.owner === user.name) return 'La revisión debe hacerla alguien distinto de quien lo ejecutó.'
        return manages || user.department === r.from || isRequester(r, user)
          ? ''
          : `La revisión corresponde a ${r.from} o a la gerencia de ${r.to}.`
      default:
        return needRequestComment(id)(db, user)
    }
  }

/** Permiso para abrir un panel. Los botones que lo abren se ocultan con esta misma regla. */
export function overlayGuard(overlay: Overlay): Guard {
  switch (overlay.type) {
    case 'req-new':
    case 'req-detail':
      return anyone
    case 'product':
    case 'import':
    case 'supplier':
    case 'supplier-request':
    case 'provider-package':
      return need(purchases)
    case 'customer-form':
    case 'sale-new':
      return need(sales)
    case 'customer-detail':
      return need(sales, finance)
    case 'customer-link':
      return needSale(overlay.saleId, sales)
    case 'sale-detail':
      return needSale(overlay.id)
    case 'quote-preview':
      return needSale(overlay.id, sales, purchases, finance)
    case 'credit-form':
    case 'agreement-form':
      return need(finance)
    case 'finance-form':
      return needSale(overlay.saleId, sales, purchases, finance)
    case 'payment-link':
    case 'adjustment-form':
    case 'adjustment-detail':
      return needSale(overlay.saleId, sales, finance)
    case 'payment-form':
    case 'invoice-form':
      return needSale(overlay.saleId, finance)
    case 'post-new':
    case 'post-detail':
    case 'campaign':
      return need(marketing)
    case 'user-form':
      return needCoordinator
    case 'password-form':
      return anyone
  }
}
