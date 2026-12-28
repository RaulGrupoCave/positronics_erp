import { REQ_STAGE } from '../data/constants'
import type { Database, Requirement } from '../types'
import { daysBetween, iso } from '../utils/dates'
import { sum } from '../utils/format'
import { isOverdue, pendingAdjustments } from './sales'

export const isOpen = (r: Requirement) => r.stage < REQ_STAGE.delivered
export const isLate = (r: Requirement) => isOpen(r) && !!r.due && r.due < iso()
export const isDueSoon = (r: Requirement) => isOpen(r) && !!r.due && r.due >= iso() && r.due <= iso(1)
export const needsApproval = (r: Requirement) =>
  r.stage === REQ_STAGE.approval || r.stage === REQ_STAGE.finalApproval

export interface ReqStats {
  active: number
  late: number
  approval: number
  done: number
  /** Porcentaje de entregas a tiempo; null si no hay entregas. */
  onTime: number | null
  /** Duración promedio en días; null si no hay entregas. */
  average: number | null
}

export function reqStats(requests: Requirement[]): ReqStats {
  const active = requests.filter(isOpen)
  const done = requests.filter((r) => !isOpen(r))
  const onTime = done.filter((r) => r.closed && r.closed <= r.due)
  return {
    active: active.length,
    late: active.filter(isLate).length,
    approval: active.filter(needsApproval).length,
    done: done.length,
    onTime: done.length ? Math.round((onTime.length / done.length) * 100) : null,
    average: done.length ? sum(done, (r) => daysBetween(r.created, r.closed ?? r.created)) / done.length : null,
  }
}

export const notificationCount = (db: Database) =>
  db.requests.filter(isLate).length +
  db.alerts.filter((a) => !a.read).length +
  db.requests.filter(needsApproval).length +
  db.sales.flatMap(pendingAdjustments).length +
  db.sales.filter(isOverdue).length
