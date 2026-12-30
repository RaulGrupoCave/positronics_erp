import { useState, type SubmitEvent } from 'react'
import { Button, Field, Panel, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { postNetworks } from '../data/constants'
import { marketingTeam } from '../services/users'
import { iso } from '../utils/dates'
import { uid } from '../utils/format'
import { formValues } from '../utils/forms'

export function PostNewPanel() {
  const { db, closeOverlay } = useErp()
  const { error, busy, submit } = useOperation()
  const [id] = useState(() => uid('POST'))

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    if (await submit({ type: 'post-new', id, values }, 'Publicación creada para aprobación.')) closeOverlay()
  }

  return (
    <Panel title="Nueva publicación" subtitle="Cronopost · doble aprobación">
      <form onSubmit={onSubmit}>
        <div className="formgrid">
          <Field label="Título del contenido" name="title" required />
          <SelectField
            label="Canal"
            name="network"
            options={postNetworks}
          />
          <Field label="Formato" name="format" required defaultValue="Carrusel" />
          <Field label="Fecha de publicación" name="date" type="date" required defaultValue={iso(5)} />
          <SelectField
            label="Responsable"
            name="owner"
            options={marketingTeam(db)}
          />
          <TextAreaField label="Copy / objetivo" name="copy" />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit" disabled={busy}>
            Guardar para aprobación
          </Button>
        </div>
      </form>
    </Panel>
  )
}
