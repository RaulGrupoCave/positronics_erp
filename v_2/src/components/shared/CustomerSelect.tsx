import type { ComponentProps } from 'react'
import { useErp } from '../../context/ErpContext'
import { completeCustomers } from '../../services/customers'

/** Lista de clientes con la ficha completa. */
export function CustomerSelect(props: ComponentProps<'select'>) {
  const { db } = useErp()
  return (
    <label className="field">
      <span>Cliente registrado *</span>
      <select required {...props}>
        <option value="">Selecciona un cliente</option>
        {completeCustomers(db).map((c) => (
          <option key={c.id} value={c.id}>
            {c.name} · {c.taxId}
          </option>
        ))}
      </select>
    </label>
  )
}
