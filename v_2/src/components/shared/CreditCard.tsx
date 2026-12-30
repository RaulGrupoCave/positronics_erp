import { useErp } from '../../context/ErpContext'
import type { Customer } from '../../types'
import { fullDateLabel } from '../../utils/dates'
import { money, round } from '../../utils/format'
import { KeyValue } from '../ui'

export function CreditCard({ customer }: { customer: Customer }) {
  // La exposición suma ventas de todos los asesores.
  const { insights } = useErp()
  const { credit } = customer
  const exposure = insights.exposure[customer.id] ?? 0
  return (
    <div className="detail-grid">
      <KeyValue label="Estado" value={credit?.status ?? 'No solicitado'} />
      <KeyValue label="Cupo aprobado" value={money(credit?.limit ?? 0)} />
      <KeyValue label="Exposición vigente" value={money(exposure)} />
      <KeyValue label="Disponible" value={money(round(Math.max(0, (credit?.limit ?? 0) - exposure)))} />
      <KeyValue label="Plazo" value={credit?.days ? `${credit.days} días` : 'Sin definir'} />
      <KeyValue label="Vigencia" value={fullDateLabel(credit?.until)} />
    </div>
  )
}
