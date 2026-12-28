import { OpenButton } from '../components/shared/Access'
import { Card, DataTable, Flag, Metric, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import type { Post } from '../types'
import { dateLabel } from '../utils/dates'

function Approval({ done }: { done: boolean }) {
  return <Flag color={done ? 'green' : 'yellow'}>{done ? 'Aprobado' : 'Pendiente'}</Flag>
}

function Production({ post }: { post: Post }) {
  if (post.state === 3) return <Flag color="green">Publicado</Flag>
  if (post.reqId) return <Flag color="blue">Requerimiento {post.reqId}</Flag>
  return <Flag>Pendiente</Flag>
}

export function CronopostPage() {
  const { db } = useErp()
  const { posts } = db
  return (
    <>
      <PageTitle title="Cronopost" subtitle="Plan editorial y doble aprobación antes de producir">
        <OpenButton variant="primary" icon="plus" overlay={{ type: 'post-new' }}>
          Nueva publicación
        </OpenButton>
      </PageTitle>
      <div className="grid g4">
        <Metric label="Publicaciones" value={posts.length} detail="Cronopost registrado" icon="calendar" />
        <Metric
          label="Por aprobar"
          value={posts.filter((p) => p.state < 2).length}
          detail="Marketing / General"
          icon="check"
        />
        <Metric
          label="Autorizadas"
          value={posts.filter((p) => p.state === 2).length}
          detail="Generan requerimiento"
          icon="palette"
        />
        <Metric
          label="Publicadas"
          value={posts.filter((p) => p.state === 3).length}
          detail="Entrega registrada"
          icon="megaphone"
        />
      </div>
      <Card title="Plan editorial" className="gap">
        <DataTable
          heads={['Publicación', 'Canal / formato', 'Fecha', 'Marketing', 'General', 'Producción / estado', '']}
          rows={posts.map((p) => ({
            key: p.id,
            cells: [
              <>
                {p.title}
                <div className="subcell">{p.owner}</div>
              </>,
              `${p.network} · ${p.format}`,
              dateLabel(p.date),
              <Approval done={p.state >= 1} />,
              <Approval done={p.state >= 2} />,
              <Production post={p} />,
              <OpenButton variant="small" overlay={{ type: 'post-detail', id: p.id }}>
                Abrir
              </OpenButton>,
            ],
          }))}
        />
      </Card>
    </>
  )
}
