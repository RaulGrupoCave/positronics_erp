import { useState, type SubmitEvent } from 'react'
import { Button, Field, FileField, Panel, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { departments, reqPriorities } from '../data/constants'
import { isCoordinator } from '../services/permissions'
import { ownerOptions } from '../services/users'
import { iso } from '../utils/dates'
import { filesError, readAttachments } from '../utils/files'
import { uid } from '../utils/format'
import { formFiles, formValues } from '../utils/forms'

export function ReqNewPanel() {
  const { db, user, view, closeOverlay } = useErp()
  const { error, setError, busy, submit } = useOperation()
  const [id] = useState(() => uid('REQ'))
  const defaultArea = view === 'technology' || view === 'support' ? 'Tecnología' : 'Marketing'

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const values = formValues(form)
    const files = formFiles(form, 'attachments')
    const problem = filesError(files)
    if (problem) {
      setError(problem)
      return
    }
    try {
      const operation = { type: 'request-new', id, values, files: await readAttachments(files) } as const
      if (await submit(operation, 'Requerimiento registrado.')) closeOverlay()
    } catch {
      setError('No se pudieron leer los archivos adjuntos.')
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
          <SelectField label="Prioridad" name="priority" options={reqPriorities} />
          <Field label="Fecha requerida" name="due" type="date" required defaultValue={iso(3)} />
          <SelectField label="Responsable propuesto" name="owner" options={ownerOptions(db)} />
          <TextAreaField label="Descripción y objetivo" name="description" />
          <FileField label="Referencias y archivos opcionales" name="attachments" />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit" disabled={busy} icon="check">
            Registrar solicitud
          </Button>
        </div>
      </form>
    </Panel>
  )
}
