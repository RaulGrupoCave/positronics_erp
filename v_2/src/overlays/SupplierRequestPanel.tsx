import type { SubmitEvent } from 'react'
import { Button, Field, Panel, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { ROLE } from '../data/users'
import { need } from '../services/permissions'
import { providerCsv } from '../services/catalog'
import type { ProviderRequest } from '../types'
import { iso } from '../utils/dates'
import { download } from '../utils/files'
import { uid, unique } from '../utils/format'
import { formValues } from '../utils/forms'

const DEFAULT_MESSAGE =
  'Por favor, actualiza los costos, disponibilidad y costos de envío de los productos de la lista adjunta. Envíanos el archivo actualizado antes de la fecha indicada.'

export function SupplierRequestPanel({ supplier }: { supplier?: string }) {
  const { db, save, notify, openOverlay } = useErp()

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const products = db.products.filter((p) => p.supplier === values.supplier)
    if (!products.length) {
      notify('El proveedor no tiene productos asociados.')
      return
    }
    const request: ProviderRequest = {
      id: uid('SOL'),
      supplier: values.supplier,
      due: values.due,
      created: iso(),
      message: values.message,
      count: products.length,
      skus: unique(products.map((p) => p.sku)),
      status: 'Preparada',
    }
    save(need(ROLE.purchases), (draft) => draft.providerRequests.unshift(request), 'Solicitud preparada.')
    const slug = request.supplier.replace(/[^a-z0-9]+/gi, '-').toLowerCase()
    download(`catalogo-${slug}.csv`, providerCsv(db.products, request.supplier))
    openOverlay({ type: 'provider-package', id: request.id })
  }

  return (
    <Panel
      title="Solicitud de actualización al proveedor"
      subtitle="Genera una lista que incluye únicamente sus productos y costos de compra."
    >
      <form onSubmit={onSubmit}>
        <div className="formgrid">
          <SelectField
            label="Proveedor"
            name="supplier"
            options={db.suppliers.map((s) => s.name)}
            defaultValue={supplier}
          />
          <Field label="Fecha requerida" name="due" type="date" required defaultValue={iso(3)} />
          <TextAreaField label="Mensaje al proveedor" name="message" defaultValue={DEFAULT_MESSAGE} />
        </div>
        <div className="callout neutral gap">
          El archivo no incluye el precio de venta de Posi ni sus márgenes.
        </div>
        <div className="actions gap">
          <Button variant="primary" type="submit" icon="file">
            Preparar solicitud y CSV
          </Button>
        </div>
      </form>
    </Panel>
  )
}
