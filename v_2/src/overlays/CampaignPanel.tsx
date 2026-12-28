import type { SubmitEvent } from 'react'
import { Button, Field, Panel, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { ROLE } from '../data/users'
import { need } from '../services/permissions'
import type { Campaign } from '../types'
import { formValues } from '../utils/forms'

export function CampaignPanel({ index }: { index?: number }) {
  const { db, save, closeOverlay } = useErp()
  const campaign = index === undefined ? undefined : db.campaigns[index]

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const next: Campaign = {
      name: values.name,
      platform: values.platform,
      spend: Number(values.spend),
      leads: Number(values.leads),
      sales: Number(values.sales),
    }
    save(need(ROLE.marketing), (draft) => {
      if (index === undefined) draft.campaigns.push(next)
      else draft.campaigns[index] = next
    }, 'Campaña guardada.')
    closeOverlay()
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
            options={['Meta Ads', 'Google Ads', 'TikTok Ads', 'Otros']}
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
        <div className="actions gap">
          <Button variant="primary" type="submit">
            Guardar campaña
          </Button>
        </div>
      </form>
    </Panel>
  )
}
