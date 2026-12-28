import { CustomerCard } from '../components/shared/CustomerCard'
import { SaleTable } from '../components/shared/SaleTable'
import { Button, Panel, PanelSection } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { customerError, taxIdLabel } from '../services/customers'
import { emptyQuote } from '../services/quotes'

export function CustomerDetailPanel({ id }: { id: string }) {
  const { db, setQuote, navigate, openOverlay } = useErp()
  const customer = db.customers.find((c) => c.id === id)
  if (!customer) return null
  const error = customerError(customer)

  const startQuote = () => {
    setQuote({ ...emptyQuote(), customerId: id, taxId: customer.taxId, owner: customer.owner })
    navigate('quote')
  }

  return (
    <Panel title={customer.name} subtitle={taxIdLabel(customer)}>
      {error && <p className="callout">Ficha incompleta. {error}</p>}
      <div className={error ? 'gap' : undefined}>
        <CustomerCard customer={customer} />
      </div>
      <div className="actions gap">
        <Button icon="edit" onClick={() => openOverlay({ type: 'customer-form', id })}>
          Editar datos
        </Button>
        <Button variant="primary" icon="calculator" disabled={!!error} onClick={startQuote}>
          Nueva cotización
        </Button>
      </div>
      <PanelSection title="Historial del cliente">
        <SaleTable sales={db.sales.filter((s) => s.customerId === id)} />
      </PanelSection>
    </Panel>
  )
}
