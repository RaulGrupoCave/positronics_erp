import type { SubmitEvent } from 'react'
import { CustomerSelect } from '../components/shared/CustomerSelect'
import { Button, Panel } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { prefillFrom } from '../services/customers'
import { formValues } from '../utils/forms'

export function CustomerLinkPanel({ saleId }: { saleId: string }) {
  const { db, openOverlay } = useErp()
  const { error, busy, submit } = useOperation()
  const sale = db.sales.find((s) => s.id === saleId)
  if (!sale) return null

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    if (await submit({ type: 'sale-customer', id: saleId, values }, 'Cliente vinculado.'))
      openOverlay({ type: 'sale-detail', id: saleId })
  }

  return (
    <Panel title="Vincular ficha de cliente" subtitle={`${sale.id} · ${sale.client}`}>
      <form onSubmit={onSubmit}>
        <div className="formgrid">
          <CustomerSelect name="customerId" />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit" disabled={busy}>
            Vincular
          </Button>
          <Button
            icon="plus"
            onClick={() =>
              openOverlay({
                type: 'customer-form',
                prefill: prefillFrom(db, sale.clientId ?? '', sale.client),
                back: { to: 'sale', id: saleId },
              })
            }
          >
            Registrar cliente
          </Button>
        </div>
      </form>
    </Panel>
  )
}
