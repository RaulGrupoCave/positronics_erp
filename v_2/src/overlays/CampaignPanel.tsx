import { useState, type SubmitEvent } from 'react'
import { Button, Field, Panel, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { campaignPlatforms } from '../data/constants'
import { uid } from '../utils/format'
import { formValues } from '../utils/forms'

export function CampaignPanel({ id }: { id?: string }) {
  const { db, closeOverlay } = useErp()
  const { error, busy, submit } = useOperation()
  const campaign = db.campaigns.find((c) => c.id === id)
  const [rev] = useState(campaign?.rev)
  const [newId] = useState(() => uid('CAM'))

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = { ...formValues(e.currentTarget), create: campaign ? '' : '1' }
    if (await submit({ type: 'campaign-save', id: id ?? newId, rev, values }, 'Campaña guardada.')) closeOverlay()
  }

  return (
    <Panel
      title={campaign ? 'Editar campaña' : 'Nueva campaña'}
      subtitle="Registro manual de métricas publicitarias."
    >
      <form onSubmit={onSubmit}>
        <div className="formgrid">
          <Field label="Nombre" name="name" required defaultValue={campaign?.name} />
          <SelectField
            label="Plataforma"
            name="platform"
            options={campaignPlatforms}
            defaultValue={campaign?.platform}
          />
          <Field
            label="Inversión ($)"
            name="spend"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={campaign?.spend ?? 0}
          />
          <Field
            label="Leads"
            name="leads"
            type="number"
            min="0"
            step="1"
            required
            defaultValue={campaign?.leads ?? 0}
          />
          <Field
            label="Ventas atribuidas ($)"
            name="sales"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={campaign?.sales ?? 0}
          />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit" disabled={busy}>
            Guardar campaña
          </Button>
        </div>
      </form>
    </Panel>
  )
}
