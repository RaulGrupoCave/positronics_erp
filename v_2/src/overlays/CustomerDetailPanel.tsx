import { OpenButton } from '../components/shared/Access'
import { CreditCard } from '../components/shared/CreditCard'
import { CustomerCard } from '../components/shared/CustomerCard'
import { SaleTable } from '../components/shared/SaleTable'
import { Button, Panel, PanelSection } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { COMPANY } from '../data/constants'
import { ROLE } from '../data/users'
import { customerError, taxIdLabel } from '../services/customers'
import { need } from '../services/permissions'
import { emptyQuote } from '../services/quotes'

export function CustomerDetailPanel({ id }: { id: string }) {
  const { db, can, setQuote, navigate } = useErp()
  const customer = db.customers.find((c) => c.id === id)
  if (!customer) return null
  const error = customerError(customer)
  const isCompany = customer.kind === COMPANY

  const canQuote = can(need(ROLE.sales))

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
        <OpenButton icon="edit" overlay={{ type: 'customer-form', id }}>
          Editar datos
        </OpenButton>
        {canQuote && (
          <Button variant="primary" icon="calculator" disabled={!!error} onClick={startQuote}>
            Nueva cotización
          </Button>
        )}
        {isCompany && (
          <OpenButton icon="credit" overlay={{ type: 'credit-form', customerId: id }}>
            Crédito y cupo
          </OpenButton>
        )}
      </div>
      <PanelSection title="Historial del cliente">
        <SaleTable sales={db.sales.filter((s) => s.customerId === id)} />
      </PanelSection>
      {isCompany && (
        <PanelSection title="Crédito">
          <CreditCard customer={customer} />
        </PanelSection>
      )}
    </Panel>
  )
}
