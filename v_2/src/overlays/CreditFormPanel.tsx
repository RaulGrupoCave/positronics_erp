import { useState, type SubmitEvent } from 'react'
import { CreditCard } from '../components/shared/CreditCard'
import { Button, Field, Panel, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { creditStatuses } from '../data/constants'
import { ROLE } from '../data/users'
import { need } from '../services/permissions'
import { addCreditReview, creditError } from '../services/finance'
import { round } from '../utils/format'
import { formValues } from '../utils/forms'

export function CreditFormPanel({ customerId }: { customerId: string }) {
  const { db, save, openOverlay } = useErp()
  const [error, setError] = useState('')
  const customer = db.customers.find((c) => c.id === customerId)
  if (!customer) return null
  const { credit } = customer

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const review = {
      status: values.status,
      limit: round(Number(values.limit)),
      days: Number(values.days),
      until: values.until,
      note: values.note.trim(),
    }
    const problem = creditError(db, customer, review)
    if (problem) {
      setError(problem)
      return
    }
    save(need(ROLE.finance), (draft) => {
      const target = draft.customers.find((c) => c.id === customerId)
      if (target) addCreditReview(target, review)
    }, 'Evaluación de prueba registrada.')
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
          <Button variant="primary" type="submit">
            Registrar evaluación
          </Button>
        </div>
        <p className="smallnote">Simulación: no concede un crédito real ni consulta un buró.</p>
      </form>
    </Panel>
  )
}
