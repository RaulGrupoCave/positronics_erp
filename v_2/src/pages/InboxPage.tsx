import { CostAlertsTable } from '../components/shared/CostAlertsTable'
import { ReqTable } from '../components/shared/ReqTable'
import { Button, Card, DataTable, Flag, LinkButton, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { isDueSoon, isLate, needsApproval } from '../services/requirements'
import { dateLabel } from '../utils/dates'

export function InboxPage() {
  const { db, navigate, openOverlay } = useErp()
  return (
    <>
      <PageTitle title="Bandeja de entrada" subtitle="Alertas, vencimientos y aprobaciones del ERP" />
      <Card title="Requerimientos que requieren atención">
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
