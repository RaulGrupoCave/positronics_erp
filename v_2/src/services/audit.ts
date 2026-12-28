import { ADJUSTMENT_REQUESTED } from '../data/constants'
import type { Database, LogEntry, User } from '../types'

/** Firma las entradas añadidas al historial; las anteriores se quedan como estaban. */
function signLog(log: LogEntry[] = [], before: LogEntry[] = [], user: User) {
  log.slice(before.length).forEach((entry) => {
    entry.by ??= user.name
  })
}

const byId = <T extends { id: string }>(items: T[]) => new Map(items.map((item) => [item.id, item]))

/** Registra quién hizo cada cambio comparando los datos antes y después de guardar. */
export function signChanges(before: Database, draft: Database, user: User) {
  const requests = byId(before.requests)
  for (const r of draft.requests) {
    const old = requests.get(r.id)
    if (!old) r.createdBy = user.id
    signLog(r.log, old?.log, user)
  }

  const posts = byId(before.posts)
  for (const p of draft.posts) {
    const old = posts.get(p.id)
    if (!old) p.createdBy = user.id
    else if (p.state > old.state && p.state <= 2) p.approvedBy = [...(p.approvedBy ?? []), user.id]
  }

  const sales = byId(before.sales)
  for (const s of draft.sales) {
    const old = sales.get(s.id)
    signLog(s.log, old?.log, user)
    s.versions.slice(old?.versions.length ?? 0).forEach((v) => {
      v.by = user.id
    })
    const adjustments = byId(old?.adjustments ?? [])
    for (const a of s.adjustments) {
      const previous = adjustments.get(a.id)
      if (!previous) a.requestedBy = user.id
      else if (previous.status === ADJUSTMENT_REQUESTED && a.status !== previous.status) a.reviewedBy = user.id
    }
  }

  const customers = byId(before.customers)
  for (const c of draft.customers)
    c.credit?.history.slice(customers.get(c.id)?.credit?.history.length ?? 0).forEach((review) => {
      review.by = user.id
    })
}

/** Nombre actual de quien hizo algo; los registros antiguos no tienen autor. */
export const authorName = (db: Database, id?: string) => db.users.find((u) => u.id === id)?.name ?? 'Sin registrar'
