import type { SubmitEvent } from 'react'
import { Button, Field, Panel, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { channels, SALE_STAGE, salesReps } from '../data/constants'
import { addDoc, addLog } from '../services/sales'
import type { Sale } from '../types'
import { iso } from '../utils/dates'
import { uid } from '../utils/format'
import { formValues } from '../utils/forms'

export function SaleNewPanel() {
  const { save, openOverlay } = useErp()

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const confirmed = values.confirmed === 'yes'
    const sale: Sale = {
      id: uid(confirmed ? 'OC' : 'PRO'),
      client: values.client,
      channel: values.channel,
      owner: values.owner,
      stage: confirmed ? SALE_STAGE.order : SALE_STAGE.prospect,
      amount: Number(values.amount),
      cost: Number(values.cost),
      paid: 0,
      docs: [],
      created: iso(),
      targetDate: values.targetDate,
      lines: [],
      log: [],
    }
    if (confirmed) addDoc(sale, 'Orden de compra')
    if (values.note) addLog(sale, values.note)
    save((draft) => draft.sales.unshift(sale), 'Operación registrada.')
    openOverlay({ type: 'sale-detail', id: sale.id })
  }

  return (
    <Panel
      title="Nueva oportunidad o venta"
      subtitle="Las ventas online y catálogo confirmadas ingresan directamente a Orden de compra."
    >
      <form onSubmit={onSubmit}>
        <div className="formgrid">
          <Field label="Cliente" name="client" required />
          <SelectField label="Canal" name="channel" options={channels} />
          <SelectField label="Asesor" name="owner" options={salesReps} />
          <Field
            label="Valor estimado ($)"
            name="amount"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={0}
          />
          <Field
            label="Costo directo estimado ($)"
            name="cost"
            type="number"
            min="0"
            step="0.01"
            defaultValue={0}
          />
          <label className="field">
            <span>Compra confirmada</span>
            <select name="confirmed">
              <option value="no">No, prospecto</option>
              <option value="yes">Sí, orden de compra</option>
            </select>
          </label>
          <Field label="Fecha objetivo (opcional)" name="targetDate" type="date" />
          <TextAreaField label="Observaciones" name="note" />
        </div>
        <div className="actions gap">
          <Button variant="primary" type="submit">
            Registrar operación
          </Button>
        </div>
      </form>
    </Panel>
  )
}
