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
import { ownerOptions, REQ_STAGE, reqStages, UNASSIGNED } from '../data/constants'
import { isOpen } from '../services/requirements'
import { addLog } from '../services/sales'
import type { Requirement } from '../types'
import { dateLabel, daysSince, iso, stamp } from '../utils/dates'
import { readAttachments, tooLarge } from '../utils/files'
import { formFiles, formValues } from '../utils/forms'

function useUpdateRequest(id: string) {
  const { save, openOverlay } = useErp()
  return (mutate: (request: Requirement) => void, message: string) => {
    save((draft) => {
      const request = draft.requests.find((r) => r.id === id)
      if (request) mutate(request)
    }, message)
    openOverlay({ type: 'req-detail', id })
  }
}

function AdvanceForm({ request }: { request: Requirement }) {
  const { notify } = useErp()
  const update = useUpdateRequest(request.id)
  const submitLabel =
    request.stage === REQ_STAGE.finalApproval
      ? 'Aprobar y cerrar'
      : request.stage === REQ_STAGE.review
        ? 'Aprobar revisión'
        : `Avanzar a ${reqStages[request.stage + 1]}`

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { owner, due, comment } = formValues(e.currentTarget)
    if (request.stage === REQ_STAGE.assignment && owner === UNASSIGNED) {
      notify('Asigna un responsable antes de ejecutar.')
      return
    }
    if (due !== request.due && !comment.trim()) {
      notify('Justifica el cambio de fecha comprometida.')
      return
    }
    update((r) => {
      r.requestedDue = r.requestedDue || r.due
      if (due !== r.due) addLog(r, `Deadline modificado: ${dateLabel(r.due)} → ${dateLabel(due)}`)
      r.owner = owner === UNASSIGNED ? '' : owner
      r.due = due
      r.stage = Math.min(REQ_STAGE.delivered, r.stage + 1)
      if (r.stage === REQ_STAGE.execution) r.startedAt = stamp()
      if (r.stage === REQ_STAGE.delivered) {
        r.closed = iso()
        r.closedAt = stamp()
      }
      addLog(r, `Avanzó a ${reqStages[r.stage]}${comment ? ` · ${comment}` : ''}`)
    }, 'Actividad actualizada.')
  }

  const requestCorrections = () =>
    update((r) => {
      r.stage = REQ_STAGE.execution
      r.corrections = (r.corrections ?? 0) + 1
      addLog(r, 'Corrección solicitada. Vuelve a ejecución.')
    }, 'Corrección registrada.')

  return (
    <form onSubmit={onSubmit}>
      <div className="formgrid">
        <SelectField
          label="Responsable"
          name="owner"
          options={ownerOptions}
          defaultValue={request.owner || UNASSIGNED}
        />
        <Field label="Fecha comprometida" name="due" type="date" required defaultValue={request.due} />
        <TextAreaField label="Comentario de avance / aprobación" name="comment" />
      </div>
      <div className="actions gap">
        <Button variant="primary" type="submit">
          {submitLabel}
        </Button>
        {request.stage === REQ_STAGE.review && (
          <Button icon="edit" onClick={requestCorrections}>
            Solicitar correcciones
          </Button>
        )}
      </div>
    </form>
  )
}

function NoteForm({ request }: { request: Requirement }) {
  const { notify } = useErp()
  const update = useUpdateRequest(request.id)

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const note = formValues(form).note.trim()
    const files = formFiles(form, 'attachments')
    if (!note && !files.length) return
    if (tooLarge(files)) {
      notify('Cada archivo debe pesar menos de 750 KB en esta demo.')
      return
    }
    try {
      const attachments = await readAttachments(files)
      update((r) => {
        r.attachments = [...(r.attachments ?? []), ...attachments]
        addLog(r, note || 'Archivo adjuntado.')
      }, 'Actividad registrada.')
    } catch {
      notify('No se pudieron leer los archivos adjuntos.')
    }
  }

  return (
    <form className="formgrid" onSubmit={onSubmit}>
      <TextAreaField label="Nuevo comentario" name="note" />
      <FileField label="Archivo o entregable" name="attachments" />
      <Button variant="wide" type="submit">
        Registrar comentario y adjuntos
      </Button>
    </form>
  )
}

export function ReqDetailPanel({ id }: { id: string }) {
  const { db } = useErp()
  const request = db.requests.find((r) => r.id === id)
  if (!request) return null
  const attachments = request.attachments ?? []

  return (
    <Panel title={request.title} subtitle={`${request.id} · ${request.from} → ${request.to}`}>
      <Stepper steps={reqStages} current={request.stage} />
      <div className="detail-grid">
        <KeyValue label="Estado" value={reqStages[request.stage]} />
        <KeyValue label="Fecha requerida" value={dateLabel(request.requestedDue || request.due)} />
        <KeyValue label="Deadline comprometido" value={dateLabel(request.due)} />
        <KeyValue label="Responsable" value={request.owner || UNASSIGNED} />
        <KeyValue label="Prioridad" value={request.priority} />
        <KeyValue label="Tiempo transcurrido" value={`${daysSince(request.created)} días`} />
      </div>
      <PanelSection title="Descripción">
        <p className="sub">{request.description || 'Sin descripción.'}</p>
      </PanelSection>
      <PanelSection title="Acciones">
        {isOpen(request) ? (
          <AdvanceForm request={request} />
        ) : (
          <p className="callout neutral">
            Entregado el {dateLabel(request.closed)}. El historial permanece disponible.
          </p>
        )}
      </PanelSection>
      <PanelSection title="Archivos y entregables">
        {attachments.map((a, i) => (
          <RowLine key={i} label={a.name}>
            <a className="btn small" href={a.data} download={a.name}>
              Descargar
            </a>
          </RowLine>
        ))}
        {!attachments.length && <p className="secondary">Sin archivos adjuntos.</p>}
      </PanelSection>
      <PanelSection title="Comunicación e historial">
        <NoteForm request={request} />
        <Timeline log={request.log} />
      </PanelSection>
    </Panel>
  )
}
