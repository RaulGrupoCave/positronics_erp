import { useState, type SubmitEvent } from 'react'
import { CreditCard } from '../components/shared/CreditCard'
import { Button, Field, Panel, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { creditStatuses } from '../data/constants'
import { formValues } from '../utils/forms'

export function CreditFormPanel({ customerId }: { customerId: string }) {
  const { db, openOverlay } = useErp()
  const { error, busy, submit } = useOperation()
  const customer = db.customers.find((c) => c.id === customerId)
  const [rev] = useState(customer?.rev)
  if (!customer) return null
  const { credit } = customer

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    if (await submit({ type: 'customer-credit', id: customerId, rev, values }, 'Evaluación de prueba registrada.'))
      openOverlay({ type: 'credit-form', customerId })
  }

  return (
    <Panel
      title="Evaluación y cupo empresarial"
      subtitle={`${customer.name} · simulación de aprobación financiera`}
    >
      <CreditCard customer={customer} />
      <form className="gap" onSubmit={onSubmit}>
        <div className="formgrid">
          <SelectField label="Estado" name="status" options={creditStatuses} defaultValue={credit?.status} />
          <Field
            label="Cupo USD *"
            name="limit"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={credit?.limit ?? 0}
          />
          <Field
            label="Plazo en días *"
            name="days"
            type="number"
            min="0"
            step="1"
            required
            defaultValue={credit?.days ?? 0}
          />
          <Field label="Vigencia" name="until" type="date" defaultValue={credit?.until} />
          <Field label="Motivo / condiciones *" name="note" required defaultValue={credit?.note} />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit" disabled={busy}>
            Registrar evaluación
          </Button>
        </div>
        <p className="smallnote">Simulación: no concede un crédito real ni consulta un buró.</p>
      </form>
    </Panel>
  )
}
