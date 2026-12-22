import { ReqSummary } from '../components/shared/ReqSummary'
import { TeamTable } from '../components/shared/TeamTable'
import { Card, PageTitle } from '../components/ui'
import { team } from '../data/constants'

export function TeamPage() {
  return (
    <>
      <PageTitle title="Equipo y productividad" subtitle="Seguimiento por persona, gerencia y cumplimiento" />
      <Card title="Productividad de los colaboradores">
        <TeamTable members={team} />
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
