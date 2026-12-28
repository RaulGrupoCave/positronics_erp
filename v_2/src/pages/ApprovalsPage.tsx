import { OpenButton } from '../components/shared/Access'
import { ReqTable } from '../components/shared/ReqTable'
import { Card, DataTable, Flag, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { needPostApproval, needRequestAdvance } from '../services/permissions'
import { needsApproval } from '../services/requirements'

export function ApprovalsPage() {
  const { db, can } = useErp()
  return (
    <>
      <PageTitle title="Mis aprobaciones" subtitle="Autorizaciones de la operación y del Cronopost" />
      <Card title="Requerimientos a revisar">
        <ReqTable requests={db.requests.filter((r) => needsApproval(r) && can(needRequestAdvance(r.id)))} />
      </Card>
      <Card title="Cronopost" className="gap">
        <DataTable
          heads={['Publicación', 'Próxima aprobación', '']}
          rows={db.posts
            .filter((p) => p.state < 2 && can(needPostApproval(p.id)))
            .map((p) => ({
              key: p.id,
              cells: [
                p.title,
                <Flag color="yellow">{p.state === 0 ? 'Marketing' : 'Coordinación General'}</Flag>,
                <OpenButton variant="small" overlay={{ type: 'post-detail', id: p.id }}>
                  Revisar
                </OpenButton>,
              ],
            }))}
        />
      </Card>
    </>
  )
}
