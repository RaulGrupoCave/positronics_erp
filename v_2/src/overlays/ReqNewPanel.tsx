import type { SubmitEvent } from 'react'
import { Button, Field, FileField, Panel, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { departments, UNASSIGNED } from '../data/constants'
import { anyone, isCoordinator } from '../services/permissions'
import { addLog } from '../services/sales'
import { ownerOptions } from '../services/users'
import type { Requirement } from '../types'
import { iso, stamp } from '../utils/dates'
import { readAttachments, tooLarge } from '../utils/files'
import { uid } from '../utils/format'
import { formFiles, formValues } from '../utils/forms'

export function ReqNewPanel() {
  const { db, user, view, save, notify, closeOverlay } = useErp()
  const defaultArea = view === 'technology' || view === 'support' ? 'Tecnología' : 'Marketing'

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const values = formValues(form)
    const files = formFiles(form, 'attachments')
    if (!values.title.trim()) return
    if (tooLarge(files)) {
      notify('Cada adjunto de la demo debe pesar menos de 750 KB.')
      return
    }
    try {
      const request: Requirement = {
        id: uid('REQ'),
        title: values.title.trim(),
        from: values.from,
        to: values.to,
        type: values.type,
        owner: values.owner === UNASSIGNED ? '' : values.owner,
        due: values.due,
        requestedDue: values.due,
        created: iso(),
        createdAt: stamp(),
        stage: 0,
        priority: values.priority,
        description: values.description,
        log: [],
        attachments: await readAttachments(files),
      }
      addLog(request, `Solicitud registrada por ${request.from}.`)
      save(anyone, (draft) => draft.requests.unshift(request), 'Requerimiento registrado.')
      closeOverlay()
    } catch {
      notify('No se pudieron leer los archivos adjuntos.')
    }
  }

  return (
    <Panel title="Nuevo requerimiento" subtitle="Solicitud transversal para cualquier gerencia.">
      <form onSubmit={onSubmit}>
        <div className="formgrid">
          <Field label="Asunto" name="title" required />
          <SelectField
            label="Gerencia solicitante"
            name="from"
            options={isCoordinator(user) ? departments : [user.department]}
            defaultValue={user.department}
          />
          <SelectField
            label="Gerencia destinataria"
            name="to"
            options={departments}
            defaultValue={defaultArea}
          />
          <Field
            label="Tipo de requerimiento"
            name="type"
            required
            placeholder="Diseño, desarrollo, consulta..."
            defaultValue={view === 'support' ? 'Soporte' : ''}
          />
          <SelectField label="Prioridad" name="priority" options={['Normal', 'Alta', 'Crítica']} />
          <Field label="Fecha requerida" name="due" type="date" required defaultValue={iso(3)} />
          <SelectField label="Responsable propuesto" name="owner" options={ownerOptions(db)} />
          <TextAreaField label="Descripción y objetivo" name="description" />
          <FileField label="Referencias y archivos opcionales" name="attachments" />
        </div>
        <div className="actions gap">
          <Button variant="primary" type="submit" icon="check">
            Registrar solicitud
          </Button>
        </div>
      </form>
    </Panel>
  )
}
