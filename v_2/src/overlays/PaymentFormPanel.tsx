import { useState, type SubmitEvent } from 'react'
import { Button, Field, Panel, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { paymentMethods } from '../data/constants'
import { ROLE } from '../data/users'
import { needSale } from '../services/permissions'
import { addPayment, paymentError } from '../services/payments'
import { saleBalance } from '../services/sales'
import { autoAdvance } from '../services/stages'
import { iso } from '../utils/dates'
import { money, round } from '../utils/format'
import { formValues } from '../utils/forms'

export function PaymentFormPanel({ saleId }: { saleId: string }) {
  const { db, save, openOverlay } = useErp()
  const [error, setError] = useState('')
  const sale = db.sales.find((s) => s.id === saleId)
  if (!sale) return null

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { method, reference, amount, date } = formValues(e.currentTarget)
    const payment = { method, reference, amount: round(Number(amount)), date }
    const problem = paymentError(db, sale, payment)
    if (problem) {
      setError(problem)
      return
    }
    save(needSale(saleId, ROLE.finance), (draft) => {
      const target = draft.sales.find((s) => s.id === saleId)
      if (!target) return
      addPayment(target, payment)
      autoAdvance(draft, target)
    }, 'Cobro de prueba registrado.')
    openOverlay({ type: 'sale-detail', id: saleId })
  }

  return (
    <Panel
      title="Registrar conciliación de prueba"
      subtitle={`${sale.id} · ${sale.client} · saldo ${money(saleBalance(sale))}`}
    >
      <p className="callout">Solo es una simulación: no acredita fondos ni conecta con bancos o pasarelas.</p>
      <form className="gap" onSubmit={onSubmit}>
        <div className="formgrid">
          <SelectField label="Medio" name="method" options={paymentMethods} />
          <Field label="Referencia única de prueba *" name="reference" required />
          <Field
            label="Importe USD *"
            name="amount"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={saleBalance(sale)}
          />
          <Field label="Fecha *" name="date" type="date" required defaultValue={iso()} />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit">
            Registrar cobro simulado
          </Button>
          <Button onClick={() => openOverlay({ type: 'sale-detail', id: saleId })}>Volver al expediente</Button>
        </div>
      </form>
    </Panel>
  )
}
