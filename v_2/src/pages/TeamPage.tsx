import { ReqSummary } from '../components/shared/ReqSummary'
import { TeamTable } from '../components/shared/TeamTable'
import { Card, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { visibleTeam } from '../services/users'

export function TeamPage() {
  const { db } = useErp()
  return (
    <>
      <PageTitle title="Equipo y productividad" subtitle="Seguimiento por persona, gerencia y cumplimiento" />
      <Card title="Productividad de los colaboradores">
        <TeamTable members={visibleTeam(db)} />
      </Card>
      <Card title="Medición independiente" className="gap">
        <div className="grid g2">
          <ReqSummary area="Marketing" />
          <ReqSummary area="Tecnología" />
        </div>
      </Card>
    </>
  )
}
