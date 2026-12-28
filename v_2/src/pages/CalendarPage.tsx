import { Button, Card, Flag, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { stageRoles, UNASSIGNED } from '../data/constants'
import { isLate, isOpen } from '../services/requirements'
import { isActive } from '../services/sales'
import { canOpenView } from '../services/permissions'
import { concernsUser } from '../services/workload'
import type { Database, Overlay, User } from '../types'
import { monthShort } from '../utils/dates'

interface AgendaEvent {
  date: string
  title: string
  detail: string
  status: string
  /** Sin panel asociado, el evento lleva a la actualización de costos. */
  overlay?: Overlay
}

function agenda(db: Database, user: User): AgendaEvent[] {
  const openSales = db.sales.filter((s) => isActive(s))
  const events: AgendaEvent[] = [
    ...db.requests.filter((r) => isOpen(r) && concernsUser(user, r)).map((r) => ({
      date: r.due,
      title: r.title,
      detail: `${r.to} · ${r.owner || UNASSIGNED}`,
      status: isLate(r) ? 'Atrasada' : 'Requerimiento',
      overlay: { type: 'req-detail' as const, id: r.id },
    })),
    ...db.posts
      .filter((p) => p.state < 3 && canOpenView(user, 'cronopost'))
      .map((p) => ({
        date: p.date,
        title: p.title,
        detail: `Cronopost · ${p.network}`,
        status: 'Publicación',
        overlay: { type: 'post-detail' as const, id: p.id },
      })),
    ...openSales.map((s) => ({
      date: s.targetDate ?? '',
      title: `Fecha objetivo · ${s.client}`,
      detail: `${stageRoles[s.stage]} · ${s.owner}`,
      status: 'Venta',
      overlay: { type: 'sale-detail' as const, id: s.id },
    })),
    ...openSales.flatMap((s) =>
      (s.activities ?? []).map((a) => ({
        date: a.next,
        title: `${a.type} · ${s.client}`,
        detail: `Comercial · ${s.owner}`,
        status: 'Seguimiento',
        overlay: { type: 'sale-detail' as const, id: s.id },
      })),
    ),
    ...db.providerRequests
      .filter((r) => r.status !== 'Actualizado' && canOpenView(user, 'catalogUpdates'))
      .map((r) => ({
        date: r.due,
        title: 'Actualización de catálogo',
        detail: r.supplier,
        status: 'Proveedor',
      })),
  ]
  return events.filter((e) => e.date).sort((a, b) => a.date.localeCompare(b.date))
}

export function CalendarPage() {
  const { db, user, navigate, openOverlay } = useErp()
  const events = agenda(db, user)
  return (
    <>
      <PageTitle title="Calendario" subtitle="Compromisos vinculados a tareas, publicaciones y solicitudes" />
      <Card title="Próximos compromisos">
        <div className="calendar-list">
          {events.map((e, i) => (
            <div key={i} className="cal-event">
              <div className="date-card">
                <b>{e.date.slice(-2)}</b>
                <span>{monthShort(e.date)}</span>
              </div>
              <div className="cal-event-body">
                <b>{e.title}</b>
                <div className="secondary">{e.detail}</div>
              </div>
              <Flag color={e.status === 'Atrasada' ? 'red' : undefined}>{e.status}</Flag>
              <Button
                variant="small"
                onClick={() => (e.overlay ? openOverlay(e.overlay) : navigate('catalogUpdates'))}
              >
                Abrir
              </Button>
            </div>
          ))}
          {!events.length && <div className="empty">Sin compromisos activos.</div>}
        </div>
      </Card>
    </>
  )
}
