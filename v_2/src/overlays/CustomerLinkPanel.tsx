import type { SubmitEvent } from 'react'
import { CustomerSelect } from '../components/shared/CustomerSelect'
import { Button, Panel } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { ROLE } from '../data/users'
import { needSale } from '../services/permissions'
import { completeCustomers, prefillFrom } from '../services/customers'
import { addLog, canChangeCustomer, setCustomer } from '../services/sales'
import { autoAdvance } from '../services/stages'
import { formValues } from '../utils/forms'

export function CustomerLinkPanel({ saleId }: { saleId: string }) {
  const { db, save, notify, openOverlay } = useErp()
  const sale = db.sales.find((s) => s.id === saleId)
  if (!sale) return null

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { customerId } = formValues(e.currentTarget)
    const customer = completeCustomers(db).find((c) => c.id === customerId)
    if (!customer) {
      notify('Selecciona una ficha completa.')
      return
    }
    if (!canChangeCustomer(sale)) {
      notify('No puede reemplazarse el comprador de un comprobante registrado.')
      return
    }
    save(needSale(saleId, ROLE.sales), (draft) => {
      const target = draft.sales.find((s) => s.id === saleId)
      if (!target) return
      setCustomer(target, customer)
      addLog(target, 'Ficha de cliente vinculada.')
      // La ficha puede ser lo único que faltaba para completar la etapa.
      autoAdvance(draft, target)
    }, 'Cliente vinculado.')
    openOverlay({ type: 'sale-detail', id: saleId })
  }

  return (
    <Panel title="Vincular ficha de cliente" subtitle={`${sale.id} · ${sale.client}`}>
      <form onSubmit={onSubmit}>
        <div className="formgrid">
          <CustomerSelect name="customerId" />
        </div>
        <div className="actions gap">
          <Button variant="primary" type="submit">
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
