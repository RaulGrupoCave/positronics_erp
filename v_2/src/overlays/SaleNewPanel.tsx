import { useRef, useState, type SubmitEvent } from 'react'
import { CustomerSelect } from '../components/shared/CustomerSelect'
import { Button, Field, Panel, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { channels } from '../data/constants'
import { entryStages } from '../services/operations'
import { canSeeCosts } from '../services/permissions'
import { assignableReps } from '../services/users'
import { uid, uidSeed } from '../utils/format'
import { formValues } from '../utils/forms'

interface SaleNewPanelProps {
  customerId?: string
  /** Lo que ya se había escrito antes de registrar un cliente. */
  draft?: Record<string, string>
}

export function SaleNewPanel({ customerId, draft = {} }: SaleNewPanelProps) {
  const { db, user, openOverlay } = useErp()
  const { error, busy, submit } = useOperation()
  // El mismo identificador en cada intento: si falla la conexión, la venta no se registra dos veces.
  const [seed] = useState(uidSeed)
  const form = useRef<HTMLFormElement>(null)
  const selected = customerId ?? draft.customerId ?? ''
  const customerOwner = db.customers.find((c) => c.id === selected)?.owner

  const registerCustomer = () => {
    if (!form.current) return
    openOverlay({ type: 'customer-form', back: { to: 'sale-new', draft: formValues(form.current) } })
  }

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const entry = entryStages.find((s) => String(s.stage) === values.entry) ?? entryStages[0]
    const id = uid(entry.prefix, seed)
    if (await submit({ type: 'sale-new', id, values }, 'Operación registrada.')) openOverlay({ type: 'sale-detail', id })
  }

  return (
    <Panel
      title="Nueva oportunidad o venta"
      subtitle="Usa la ficha completa del cliente. Todos los canales ingresan al mismo flujo."
    >
      <form ref={form} onSubmit={onSubmit}>
        <div className="formgrid">
          <CustomerSelect name="customerId" defaultValue={selected} />
          <div className="actions align-end">
            <Button icon="plus" onClick={registerCustomer}>
              Nuevo cliente
            </Button>
          </div>
          <SelectField label="Canal" name="channel" options={channels} defaultValue={draft.channel} />
          <SelectField
            label="Asesor"
            name="owner"
            options={assignableReps(db, user, draft.owner ?? customerOwner)}
            defaultValue={draft.owner ?? customerOwner}
          />
          <Field
            label="Valor estimado ($)"
            name="amount"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={draft.amount ?? 0}
          />
          {canSeeCosts(user) && (
            <Field
              label="Costo directo estimado ($)"
              name="cost"
              type="number"
              min="0"
              step="0.01"
              defaultValue={draft.cost ?? 0}
            />
          )}
          <label className="field">
            <span>Etapa de ingreso *</span>
            <select name="entry" defaultValue={draft.entry}>
              {entryStages.map(({ stage, label }) => (
                <option key={stage} value={stage}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <Field label="Fecha objetivo (opcional)" name="targetDate" type="date" defaultValue={draft.targetDate} />
          <TextAreaField label="Observaciones" name="note" defaultValue={draft.note} />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit" disabled={busy}>
            Registrar operación
          </Button>
        </div>
      </form>
    </Panel>
  )
}
