import { useErp } from '../../context/ErpContext'
import { creditAvailable, creditExposure } from '../../services/finance'
import type { Customer } from '../../types'
import { fullDateLabel } from '../../utils/dates'
import { money } from '../../utils/format'
import { KeyValue } from '../ui'

export function CreditCard({ customer }: { customer: Customer }) {
  // La exposición suma ventas de todos los asesores.
  const { allData: db } = useErp()
  const { credit } = customer
  return (
    <div className="detail-grid">
      <KeyValue label="Estado" value={credit?.status ?? 'No solicitado'} />
      <KeyValue label="Cupo aprobado" value={money(credit?.limit ?? 0)} />
      <KeyValue label="Exposición vigente" value={money(creditExposure(db, customer))} />
      <KeyValue label="Disponible" value={money(creditAvailable(db, customer))} />
      <KeyValue label="Plazo" value={credit?.days ? `${credit.days} días` : 'Sin definir'} />
      <KeyValue label="Vigencia" value={fullDateLabel(credit?.until)} />
    </div>
  )
}
