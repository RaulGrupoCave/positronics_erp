import { useErp } from '../../context/ErpContext'
import { reqStats } from '../../services/requirements'
import type { ReqArea } from '../../types'
import { num } from '../../utils/format'
import { Card, Flag, LinkButton, MiniStats, RowLine } from '../ui'

export function ReqSummary({ area }: { area: ReqArea }) {
  const { db, navigate } = useErp()
  const stats = reqStats(db.requests.filter((r) => r.to === area))
  return (
    <Card
      title={`Requerimientos · ${area}`}
      className="req-card"
      action={
        <LinkButton onClick={() => navigate(area === 'Marketing' ? 'marketing' : 'technology')}>
          Ver control
        </LinkButton>
      }
    >
      <MiniStats
        items={[
          { value: stats.active, label: 'Activos' },
          { value: stats.late, label: 'Atrasados', alert: true },
          { value: stats.approval, label: 'Por aprobar' },
        ]}
      />
      <RowLine label="Entregas a tiempo">
        {stats.onTime === null ? (
          <Flag>Sin entregas</Flag>
        ) : (
          <Flag color={stats.onTime >= 80 ? 'green' : 'yellow'}>{stats.onTime}%</Flag>
        )}
      </RowLine>
      <RowLine label="Promedio de ejecución total">
        <b>{stats.average === null ? '—' : `${num(stats.average)} días`}</b>
      </RowLine>
    </Card>
  )
}
