import { addressText, taxIdLabel } from '../../services/customers'
import type { Customer } from '../../types'
import { KeyValue } from '../ui'

export function CustomerCard({ customer }: { customer?: Customer }) {
  if (!customer)
    return (
      <p className="callout">
        Ficha de cliente pendiente. Registra o vincula los datos completos antes de avanzar.
      </p>
    )
  return (
    <div className="detail-grid">
      <KeyValue label="Identificación fiscal" value={taxIdLabel(customer)} />
      <KeyValue label="Correo de facturación" value={customer.email} />
      <KeyValue label="Teléfono / WhatsApp" value={customer.phone} />
      <KeyValue label="Tipo de cliente" value={customer.kind} />
      <KeyValue label="Dirección de facturación" value={addressText(customer.billing)} />
      <KeyValue
        label="Dirección de entrega"
        value={customer.sameAddress ? 'Igual a facturación' : addressText(customer.shipping)}
      />
    </div>
  )
}
