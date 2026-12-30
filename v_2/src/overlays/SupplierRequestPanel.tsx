import { useState, type SubmitEvent } from 'react'
import { Button, Field, Panel, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { providerCsv } from '../services/catalog'
import { iso } from '../utils/dates'
import { download } from '../utils/files'
import { uid } from '../utils/format'
import { formValues } from '../utils/forms'

const DEFAULT_MESSAGE =
  'Por favor, actualiza los costos, disponibilidad y costos de envío de los productos de la lista adjunta. Envíanos el archivo actualizado antes de la fecha indicada.'

export function SupplierRequestPanel({ supplier }: { supplier?: string }) {
  const { db, openOverlay } = useErp()
  const { error, busy, submit } = useOperation()
  const [id] = useState(() => uid('SOL'))

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const csv = providerCsv(db.products, values.supplier)
    if (!(await submit({ type: 'supplier-request', id, values }, 'Solicitud preparada.'))) return
    const slug = values.supplier.replace(/[^a-z0-9]+/gi, '-').toLowerCase()
    download(`catalogo-${slug}.csv`, csv)
    openOverlay({ type: 'provider-package', id })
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
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit" disabled={busy} icon="file">
            Preparar solicitud y CSV
          </Button>
        </div>
      </form>
    </Panel>
  )
}
