import type { SubmitEvent } from 'react'
import {
  Button,
  Field,
  FileField,
  KeyValue,
  Panel,
  PanelSection,
  RowLine,
  SelectField,
  Stepper,
  TextAreaField,
  Timeline,
} from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { REQ_STAGE, reqStages, UNASSIGNED } from '../data/constants'
import type { Operation } from '../services/operations'
import { isOpen } from '../services/requirements'
import { ownerOptions } from '../services/users'
import { authorName } from '../services/audit'
import { managesArea, needRequestAdvance, needRequestComment } from '../services/permissions'
import type { Requirement } from '../types'
import { dateLabel, daysSince } from '../utils/dates'
import { docHref, filesError, readAttachments } from '../utils/files'
import { formFiles, formValues } from '../utils/forms'

/** Guarda un cambio y vuelve a abrir el requerimiento; si no se puede, avisa y conserva lo escrito. */
function useUpdateRequest(id: string) {
  const { notify, openOverlay } = useErp()
  const { busy, submit } = useOperation(notify)
  const update = async (operation: Omit<Operation, 'id'>, message: string) => {
    if (await submit({ ...operation, id }, message)) openOverlay({ type: 'req-detail', id })
  }
  return { busy, update }
}

function AdvanceForm({ request }: { request: Requirement }) {
  const { db, user } = useErp()
  const assigns = managesArea(user, request.to)
  const { busy, update } = useUpdateRequest(request.id)
  // La etapa que se está viendo: si otra persona ya la completó, no se avanza dos veces.
  const stage = String(request.stage)
  const submitLabel =
    request.stage === REQ_STAGE.finalApproval
      ? 'Aprobar y cerrar'
      : request.stage === REQ_STAGE.review
        ? 'Aprobar revisión'
        : `Avanzar a ${reqStages[request.stage + 1]}`

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    void update({ type: 'request-advance', values: { ...formValues(e.currentTarget), stage } }, 'Actividad actualizada.')
  }

  const requestCorrections = () =>
    void update({ type: 'request-correct', values: { stage } }, 'Corrección registrada.')

  return (
    <form onSubmit={onSubmit}>
      <div className="formgrid">
        <SelectField
          label="Responsable"
          name="owner"
          options={ownerOptions(db, request.owner)}
          defaultValue={request.owner || UNASSIGNED}
          disabled={!assigns}
        />
        <Field label="Fecha comprometida" name="due" type="date" required defaultValue={request.due} />
        <TextAreaField label="Comentario de avance / aprobación" name="comment" />
      </div>
      <div className="actions gap">
        <Button variant="primary" type="submit" disabled={busy}>
          {submitLabel}
        </Button>
        {request.stage === REQ_STAGE.review && (
          <Button icon="edit" disabled={busy} onClick={requestCorrections}>
            Solicitar correcciones
          </Button>
        )}
      </div>
    </form>
  )
}

function NoteForm({ request }: { request: Requirement }) {
  const { notify } = useErp()
  const { busy, update } = useUpdateRequest(request.id)

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const values = formValues(form)
    const files = formFiles(form, 'attachments')
    if (!values.note.trim() && !files.length) return
    const problem = filesError(files)
    if (problem) {
      notify(problem)
      return
    }
    try {
      await update({ type: 'request-comment', values, files: await readAttachments(files) }, 'Actividad registrada.')
    } catch {
      notify('No se pudieron leer los archivos adjuntos.')
    }
  }

  return (
    <form className="formgrid" onSubmit={onSubmit}>
      <TextAreaField label="Nuevo comentario" name="note" />
      <FileField label="Archivo o entregable" name="attachments" />
      <Button variant="wide" type="submit" disabled={busy}>
        Registrar comentario y adjuntos
      </Button>
    </form>
  )
}

export function ReqDetailPanel({ id }: { id: string }) {
  const { db, allData, user, can } = useErp()
  const request = db.requests.find((r) => r.id === id)
  if (!request) return null
  const attachments = request.attachments ?? []
  const denied = needRequestAdvance(id)(allData, user)

  return (
    <Panel title={request.title} subtitle={`${request.id} · ${request.from} → ${request.to}`}>
      <Stepper steps={reqStages} current={request.stage} />
      <div className="detail-grid">
        <KeyValue label="Estado" value={reqStages[request.stage]} />
        <KeyValue label="Fecha requerida" value={dateLabel(request.requestedDue || request.due)} />
        <KeyValue label="Deadline comprometido" value={dateLabel(request.due)} />
        <KeyValue label="Responsable" value={request.owner || UNASSIGNED} />
        <KeyValue label="Solicitado por" value={authorName(db, request.createdBy)} />
        <KeyValue label="Prioridad" value={request.priority} />
        <KeyValue label="Tiempo transcurrido" value={`${daysSince(request.created)} días`} />
      </div>
      <PanelSection title="Descripción">
        <p className="sub">{request.description || 'Sin descripción.'}</p>
      </PanelSection>
      <PanelSection title="Acciones">
        {isOpen(request) ? (
          denied ? (
            <p className="callout neutral">{denied}</p>
          ) : (
            <AdvanceForm request={request} />
          )
        ) : (
          <p className="callout neutral">
            Entregado el {dateLabel(request.closed)}. El historial permanece disponible.
          </p>
        )}
      </PanelSection>
      <PanelSection title="Archivos y entregables">
        {attachments.map((a, i) => (
          <RowLine key={i} label={a.name}>
            <a className="btn small" href={docHref(a)} download={a.name}>
              Descargar
            </a>
          </RowLine>
        ))}
        {!attachments.length && <p className="secondary">Sin archivos adjuntos.</p>}
      </PanelSection>
      <PanelSection title="Comunicación e historial">
        {can(needRequestComment(id)) && <NoteForm request={request} />}
        <Timeline log={request.log} />
      </PanelSection>
    </Panel>
  )
}
