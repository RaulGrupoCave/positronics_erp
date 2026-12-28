import type { SubmitEvent } from 'react'
import { Button, Field, Panel, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { ROLE } from '../data/users'
import { need } from '../services/permissions'
import { marketingTeam } from '../services/users'
import type { Post } from '../types'
import { iso } from '../utils/dates'
import { uid } from '../utils/format'
import { formValues } from '../utils/forms'

export function PostNewPanel() {
  const { db, save, closeOverlay } = useErp()

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { title, network, format, date, owner, copy } = formValues(e.currentTarget)
    const post: Post = { id: uid('POST'), title, network, date, owner, state: 0, format, copy, reqId: null }
    save(need(ROLE.marketing), (draft) => draft.posts.unshift(post), 'Publicación creada para aprobación.')
    closeOverlay()
  }

  return (
    <Panel title="Nueva publicación" subtitle="Cronopost · doble aprobación">
      <form onSubmit={onSubmit}>
        <div className="formgrid">
          <Field label="Título del contenido" name="title" required />
          <SelectField
            label="Canal"
            name="network"
            options={['Instagram', 'Facebook', 'TikTok', 'Meta Ads', 'Google Ads', 'Otros']}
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
        <div className="actions gap">
          <Button variant="primary" type="submit">
            Guardar para aprobación
          </Button>
        </div>
      </form>
    </Panel>
  )
}
