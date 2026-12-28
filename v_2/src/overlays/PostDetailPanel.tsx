import { Button, Flag, KeyValue, Panel, PanelSection, RowLine } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { REQ_STAGE } from '../data/constants'
import { ROLE } from '../data/users'
import { authorName } from '../services/audit'
import { need, needPostApproval } from '../services/permissions'
import type { Post } from '../types'
import { dateLabel, iso, stamp } from '../utils/dates'
import { uid } from '../utils/format'

function PostActions({ post }: { post: Post }) {
  const { db, allData, user, can, save, openOverlay } = useErp()
  const request = db.requests.find((r) => r.id === post.reqId)

  /** La segunda aprobación genera el requerimiento de producción. */
  const approve = () =>
    save(needPostApproval(post.id), (draft) => {
      const saved = draft.posts.find((p) => p.id === post.id)
      if (!saved || saved.state >= 2) return
      saved.state++
      if (saved.state < 2 || saved.reqId) return
      const id = uid('REQ')
      draft.requests.unshift({
        id,
        title: saved.title,
        from: 'Marketing',
        to: 'Marketing',
        type: 'Cronopost',
        owner: saved.owner,
        due: saved.date,
        created: iso(),
        stage: REQ_STAGE.assignment,
        priority: 'Normal',
        description: saved.copy,
        log: [
          {
            at: stamp(),
            msg: 'Generado desde Cronopost aprobado por Marketing y Coordinación General.',
          },
        ],
      })
      saved.reqId = id
    }, 'Aprobación registrada.')

  const publish = () =>
    save(need(ROLE.marketing), (draft) => {
      const saved = draft.posts.find((p) => p.id === post.id)
      if (saved) saved.state = 3
    }, 'Publicación registrada manualmente.')

  if (post.state === 3) return <Flag color="green">Publicado</Flag>
  const denied = needPostApproval(post.id)(allData, user)
  if (post.state < 2 && denied) return <p className="callout neutral">{denied}</p>
  if (post.state < 2)
    return (
      <Button variant="primary" icon="check" onClick={approve}>
        Aprobar como {post.state === 0 ? 'Marketing' : 'Coordinación General'}
      </Button>
    )
  return (
    <>
      {request && (
        <RowLine label="Requerimiento de producción">
          <Button variant="small" onClick={() => openOverlay({ type: 'req-detail', id: request.id })}>
            Abrir {request.id}
          </Button>
        </RowLine>
      )}
      {request?.stage === REQ_STAGE.delivered && can(need(ROLE.marketing)) ? (
        <Button variant="primary" icon="check" onClick={publish}>
          Registrar publicación
        </Button>
      ) : (
        <p className="callout neutral gap">
          La publicación requiere la entrega del requerimiento de producción.
        </p>
      )}
    </>
  )
}

export function PostDetailPanel({ id }: { id: string }) {
  const { db } = useErp()
  const post = db.posts.find((p) => p.id === id)
  if (!post) return null
  return (
    <Panel title={post.title} subtitle={`${post.network} · ${dateLabel(post.date)}`}>
      <div className="detail-grid">
        <KeyValue label="Formato" value={post.format} />
        <KeyValue label="Responsable" value={post.owner} />
        <KeyValue label="Creada por" value={authorName(db, post.createdBy)} />
        <KeyValue
          label="Marketing"
          value={post.state >= 1 ? `Aprobado · ${authorName(db, post.approvedBy?.[0])}` : 'Pendiente'}
        />
        <KeyValue
          label="Coordinación General"
          value={post.state >= 2 ? `Aprobado · ${authorName(db, post.approvedBy?.[1])}` : 'Pendiente'}
        />
      </div>
      <PanelSection title="Copy y objetivo">
        <p className="sub">{post.copy}</p>
      </PanelSection>
      <PanelSection title="Acción">
        <PostActions post={post} />
      </PanelSection>
      <p className="smallnote">
        Las aprobaciones son de demostración; la autenticación por cargo se implementará en producción.
      </p>
    </Panel>
  )
}
