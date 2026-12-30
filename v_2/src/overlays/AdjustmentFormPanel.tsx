import type { SubmitEvent } from 'react'
import { Button, Field, KeyValue, Panel, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { adjustmentTypes } from '../data/constants'
import { netInvoice, netPaid } from '../services/sales'
import { money } from '../utils/format'
import { formValues } from '../utils/forms'

export function AdjustmentFormPanel({ saleId }: { saleId: string }) {
  const { db, openOverlay } = useErp()
  const { error, busy, submit } = useOperation()
  const sale = db.sales.find((s) => s.id === saleId)
  if (!sale) return null

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    if (await submit({ type: 'sale-adjustment', id: saleId, values }, 'Solicitud de ajuste registrada.'))
      openOverlay({ type: 'sale-detail', id: saleId })
  }

  return (
    <Panel title="Solicitud de ajuste" subtitle={`${sale.id} · ${sale.client}`}>
      <p className="callout neutral">
        Solo es una simulación. La solicitud no cambia ningún importe hasta que se registre la decisión.
      </p>
      <div className="detail-grid gap">
        <KeyValue label="Factura neta (demo)" value={money(netInvoice(sale))} />
        <KeyValue label="Cobrado neto (demo)" value={money(netPaid(sale))} />
      </div>
      <form className="gap" onSubmit={onSubmit}>
        <div className="formgrid">
          <SelectField label="Tipo" name="type" options={adjustmentTypes} />
          <Field
            label="Importe del ajuste USD *"
            name="amount"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={0}
          />
          <TextAreaField label="Motivo, productos, cantidades y evidencia *" name="reason" required />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit" disabled={busy}>
            Solicitar revisión
          </Button>
          <Button onClick={() => openOverlay({ type: 'sale-detail', id: saleId })}>Volver al expediente</Button>
        </div>
      </form>
    </Panel>
  )
}
