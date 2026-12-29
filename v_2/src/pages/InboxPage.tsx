import { GoLink, OpenButton } from '../components/shared/Access'
import { CostAlertsTable } from '../components/shared/CostAlertsTable'
import { SaleAlertsTable } from '../components/shared/SaleAlertsTable'
import { ReqTable } from '../components/shared/ReqTable'
import { Card, DataTable, Flag, PageTitle, RowLine } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { isDueSoon, isLate, needsApproval } from '../services/requirements'
import { ROLE } from '../data/users'
import { hasRole } from '../services/permissions'
import { saleAlerts } from '../services/saleAlerts'
import { isOverdue, pendingAdjustments } from '../services/sales'
import { concernsUser } from '../services/workload'
import { dateLabel } from '../utils/dates'

export function InboxPage() {
  const { db, allData, user, canView } = useErp()
  const worksOnSales = hasRole(user, ROLE.sales, ROLE.purchases, ROLE.warehouse, ROLE.finance)
  return (
    <>
      <PageTitle title="Bandeja de entrada" subtitle="Alertas, vencimientos y aprobaciones del ERP" />
      {worksOnSales && (
        <Card title="Avisos de ventas">
          <SaleAlertsTable alerts={saleAlerts(allData, user)} />
        </Card>
      )}
      {canView('financialApprovals') && (
        <Card
        className="gap"
        title="Alertas financieras"
        action={<GoLink to="financialApprovals">Ver aprobaciones</GoLink>}
      >
        <RowLine label="Ajustes pendientes">
          <Flag color="yellow">{db.sales.flatMap(pendingAdjustments).length} solicitudes</Flag>
        </RowLine>
        <RowLine label="Cartera vencida">
          <Flag color="red">{db.sales.filter(isOverdue).length} operaciones</Flag>
        </RowLine>
      </Card>
      )}
      <Card title="Requerimientos que requieren atención" className="gap">
        <ReqTable
          requests={db.requests.filter(
            (r) => concernsUser(user, r) && (isLate(r) || isDueSoon(r) || needsApproval(r)),
          )}
        />
      </Card>
      {canView('catalogUpdates') && (
        <Card
        title="Costos de compra y envío"
        className="gap"
        action={<GoLink to="catalogUpdates">Actualizar catálogo</GoLink>}
      >
        <CostAlertsTable />
      </Card>
      )}
      {canView('cronopost') && (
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
                <OpenButton variant="small" overlay={{ type: 'post-detail', id: p.id }}>
                  Abrir
                </OpenButton>,
              ],
            }))}
        />
      </Card>
      )}
    </>
  )
}
