import { CostAlertsTable } from '../components/shared/CostAlertsTable'
import { ReqTable } from '../components/shared/ReqTable'
import { Button, Card, DataTable, Flag, LinkButton, PageTitle, RowLine } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { isDueSoon, isLate, needsApproval } from '../services/requirements'
import { isOverdue, pendingAdjustments } from '../services/sales'
import { dateLabel } from '../utils/dates'

export function InboxPage() {
  const { db, navigate, openOverlay } = useErp()
  return (
    <>
      <PageTitle title="Bandeja de entrada" subtitle="Alertas, vencimientos y aprobaciones del ERP" />
      <Card
        title="Alertas financieras"
        action={<LinkButton onClick={() => navigate('financialApprovals')}>Ver aprobaciones</LinkButton>}
      >
        <RowLine label="Ajustes pendientes">
          <Flag color="yellow">{db.sales.flatMap(pendingAdjustments).length} solicitudes</Flag>
        </RowLine>
        <RowLine label="Cartera vencida">
          <Flag color="red">{db.sales.filter(isOverdue).length} operaciones</Flag>
        </RowLine>
      </Card>
      <Card title="Requerimientos que requieren atención" className="gap">
        <ReqTable requests={db.requests.filter((r) => isLate(r) || isDueSoon(r) || needsApproval(r))} />
      </Card>
      <Card
        title="Costos de compra y envío"
        className="gap"
        action={<LinkButton onClick={() => navigate('catalogUpdates')}>Actualizar catálogo</LinkButton>}
      >
        <CostAlertsTable />
      </Card>
      <Card title="Cronopost pendiente de aprobación" className="gap">
        <DataTable
          heads={['Publicación', 'Fecha', 'Estado', '']}
          rows={db.posts
            .filter((p) => p.state < 2)
            .map((p) => ({
              key: p.id,
              cells: [
                p.title,
                dateLabel(p.date),
                <Flag color="yellow">{p.state === 0 ? 'Marketing' : 'Coordinación General'}</Flag>,
                <Button variant="small" onClick={() => openOverlay({ type: 'post-detail', id: p.id })}>
                  Abrir
                </Button>,
              ],
            }))}
        />
      </Card>
    </>
  )
}
