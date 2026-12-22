import { ReqTable } from '../components/shared/ReqTable'
import { SaleTable } from '../components/shared/SaleTable'
import { Card, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { isOpen } from '../services/requirements'
import { isClosed } from '../services/sales'

export function TasksPage() {
  const { db } = useErp()
  return (
    <>
      <PageTitle title="Mis tareas" subtitle="Bandeja operativa de todos los responsables · vista gerencial" />
      <Card title="Requerimientos activos">
        <ReqTable
          requests={db.requests.filter(isOpen).sort((a, b) => (a.due || '').localeCompare(b.due || ''))}
        />
      </Card>
      <Card title="Ventas que requieren acción" className="gap">
        <SaleTable sales={db.sales.filter((s) => !isClosed(s))} />
      </Card>
    </>
  )
}
