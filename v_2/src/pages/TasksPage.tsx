import { ReqTable } from '../components/shared/ReqTable'
import { SaleTable } from '../components/shared/SaleTable'
import { Card, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { userRequests, userSales } from '../services/workload'

export function TasksPage() {
  const { db, user } = useErp()
  return (
    <>
      <PageTitle title="Mis tareas" subtitle="Requerimientos asignados y ventas cuya etapa actual te corresponde" />
      <Card title="Requerimientos activos">
        <ReqTable
          requests={userRequests(db, user).sort((a, b) => (a.due || '').localeCompare(b.due || ''))}
        />
      </Card>
      <Card title="Ventas que requieren acción" className="gap">
        <SaleTable sales={userSales(db, user)} />
      </Card>
    </>
  )
}
