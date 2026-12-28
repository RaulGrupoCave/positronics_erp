import { useRef, type SubmitEvent } from 'react'
import { CustomerSelect } from '../components/shared/CustomerSelect'
import { Button, Field, Panel, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { channels, SALE_STAGE } from '../data/constants'
import { canSeeCosts, needOwnSale } from '../services/permissions'
import { completeCustomers } from '../services/customers'
import { addDoc, addLog, newSaleRecords, setCustomer } from '../services/sales'
import { assignableReps } from '../services/users'
import type { Sale } from '../types'
import { iso } from '../utils/dates'
import { uid } from '../utils/format'
import { formValues } from '../utils/forms'

const entryStages = [
  { stage: SALE_STAGE.prospect, label: 'Prospección', prefix: 'PRO' },
  { stage: SALE_STAGE.visits, label: 'Visitas y reuniones', prefix: 'PRO' },
  { stage: SALE_STAGE.quote, label: 'Cotización', prefix: 'COT' },
  { stage: SALE_STAGE.order, label: 'Orden de compra confirmada', prefix: 'OC' },
]

interface SaleNewPanelProps {
  customerId?: string
  /** Lo que ya se había escrito antes de registrar un cliente. */
  draft?: Record<string, string>
}

export function SaleNewPanel({ customerId, draft = {} }: SaleNewPanelProps) {
  const { db, user, save, notify, openOverlay } = useErp()
  const form = useRef<HTMLFormElement>(null)
  const selected = customerId ?? draft.customerId ?? ''
  const customerOwner = db.customers.find((c) => c.id === selected)?.owner

  const registerCustomer = () => {
    if (!form.current) return
    openOverlay({ type: 'customer-form', back: { to: 'sale-new', draft: formValues(form.current) } })
  }

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const customer = completeCustomers(db).find((c) => c.id === values.customerId)
    if (!customer) {
      notify('Registra o selecciona un cliente completo.')
      return
    }
    const entry = entryStages.find((s) => String(s.stage) === values.entry) ?? entryStages[0]
    const sale: Sale = {
      id: uid(entry.prefix),
      client: customer.name,
      channel: values.channel,
      owner: values.owner,
      stage: entry.stage,
      amount: Number(values.amount),
      cost: Number(values.cost ?? 0),
      paid: 0,
      docs: [],
      created: iso(),
      targetDate: values.targetDate,
      lines: [],
      log: [],
      ...newSaleRecords(),
    }
    setCustomer(sale, customer)
    if (entry.stage === SALE_STAGE.order) addDoc(sale, 'Orden de compra')
    if (values.note) addLog(sale, values.note)
    if (save(needOwnSale(sale.owner), (data) => data.sales.unshift(sale), 'Operación registrada.'))
      openOverlay({ type: 'sale-detail', id: sale.id })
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
        <div className="actions gap">
          <Button variant="primary" type="submit">
            Registrar operación
          </Button>
        </div>
      </form>
    </Panel>
  )
}
