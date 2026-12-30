import { stageRoles } from '../data/constants'
import { ROLE } from '../data/users'
import type { Database, Requirement, Sale, User } from '../types'
import { canOpenView, canSeeSale, hasRole, isCoordinator } from './permissions'
import type { SaleNotice } from './saleAlerts'
import { isLate, isOpen, needsApproval } from './requirements'
import { isActive, isOverdue, pendingAdjustments } from './sales'

/** Requerimientos que interesan al usuario: todos en Coordinación, los de su área si es gerente o los propios. */
export const concernsUser = (user: User, r: Requirement) =>
  isCoordinator(user) ||
  (user.role === ROLE.manager && (r.to === user.department || r.from === user.department)) ||
  r.owner === user.name ||
  r.createdBy === user.id

/** Requerimientos abiertos por hacer: los asignados al usuario o los que recibe el área que dirige. */
export const userRequests = (db: Database, user: User) =>
  db.requests.filter(
    (r) =>
      isOpen(r) &&
      (isCoordinator(user) || r.owner === user.name || (user.role === ROLE.manager && r.to === user.department)),
  )

/** Ventas en curso cuya etapa actual corresponde al usuario. */
export const userSales = (db: Database, user: User): Sale[] =>
  db.sales.filter((s) => isActive(s) && canSeeSale(user, s) && hasRole(user, stageRoles[s.stage]))

/** Avisos del usuario; coinciden con lo que muestra su bandeja de entrada. */
export function notificationCount(db: Database, user: User, notices: SaleNotice[]): number {
  const requests = db.requests.filter((r) => concernsUser(user, r))
  const costs = canOpenView(user, 'catalogUpdates') ? db.alerts.filter((a) => !a.read).length : 0
  const finance = canOpenView(user, 'financialApprovals')
    ? db.sales.flatMap(pendingAdjustments).length + db.sales.filter(isOverdue).length
    : 0
  const sales = notices.filter((n) => n.listed).length
  return requests.filter(isLate).length + requests.filter(needsApproval).length + costs + finance + sales
}
