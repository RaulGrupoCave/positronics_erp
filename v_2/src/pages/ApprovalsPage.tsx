import { ReqTable } from '../components/shared/ReqTable'
import { Button, Card, DataTable, Flag, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { needsApproval } from '../services/requirements'

export function ApprovalsPage() {
  const { db, openOverlay } = useErp()
  return (
    <>
      <PageTitle title="Mis aprobaciones" subtitle="Autorizaciones de la operación y del Cronopost" />
      <Card title="Requerimientos a revisar">
        <ReqTable requests={db.requests.filter(needsApproval)} />
      </Card>
      <Card title="Cronopost" className="gap">
        <DataTable
          heads={['Publicación', 'Próxima aprobación', '']}
          rows={db.posts
            .filter((p) => p.state < 2)
            .map((p) => ({
              key: p.id,
              cells: [
                p.title,
                <Flag color="yellow">{p.state === 0 ? 'Marketing' : 'Coordinación General'}</Flag>,
                <Button variant="small" onClick={() => openOverlay({ type: 'post-detail', id: p.id })}>
                  Revisar
                </Button>,
              ],
            }))}
        />
      </Card>
    </>
  )
}
