import { useState, type SubmitEvent } from 'react'
import { Button, Field, Panel, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { LINK_PURPOSE, linkPurposes } from '../data/constants'
import { pendingAdvance } from '../services/payments'
import { saleBalance } from '../services/sales'
import { iso } from '../utils/dates'
import { money } from '../utils/format'
import { formValues } from '../utils/forms'

export function PaymentLinkPanel({ saleId }: { saleId: string }) {
  const { db, openOverlay } = useErp()
  const [purpose, setPurpose] = useState<string>(LINK_PURPOSE.balance)
  const { error, busy, submit } = useOperation()
  const sale = db.sales.find((s) => s.id === saleId)
  if (!sale) return null

  const suggested: Record<string, number> = {
    [LINK_PURPOSE.balance]: saleBalance(sale),
    [LINK_PURPOSE.advance]: pendingAdvance(sale),
  }

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const operation = { type: 'sale-link', id: saleId, values: formValues(e.currentTarget) } as const
    if (await submit(operation, 'Solicitud registrada. Kushki está pendiente de integración.'))
      openOverlay({ type: 'sale-detail', id: saleId })
  }

  return (
    <Panel
      title="Preparar solicitud de enlace de pago"
      subtitle={`${sale.id} · ${sale.client} · saldo ${money(saleBalance(sale))}`}
    >
      <p className="callout neutral">
        Kushki: integración pendiente. Este registro no crea un enlace cobrable ni procesa dinero.
      </p>
      <form className="gap" onSubmit={onSubmit}>
        <div className="formgrid">
          <SelectField
            label="Concepto"
            name="purpose"
            options={linkPurposes}
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
          />
          <Field
            key={purpose}
            label="Importe USD *"
            name="amount"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={suggested[purpose] ?? ''}
          />
          <Field label="Vencimiento *" name="until" type="date" min={iso()} required defaultValue={iso(7)} />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit" disabled={busy}>
            Preparar solicitud
          </Button>
          <Button onClick={() => openOverlay({ type: 'sale-detail', id: saleId })}>Volver al expediente</Button>
        </div>
      </form>
    </Panel>
  )
}
