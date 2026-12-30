import { useState, type SubmitEvent } from 'react'
import { Button, DataTable, Field, Panel, PanelSection, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { margin } from '../services/catalog'
import { dateLabel } from '../utils/dates'
import { money, num, uid } from '../utils/format'
import { formValues } from '../utils/forms'

export function ProductPanel({ id }: { id?: string }) {
  const { db, closeOverlay } = useErp()
  const { error, busy, submit } = useOperation()
  const product = db.products.find((p) => p.id === id)
  const [rev] = useState(product?.rev)
  const [newId] = useState(() => uid('PR'))
  const history = product?.history ?? []
  // Solo los importes se controlan: alimentan el cálculo de margen en vivo.
  const [amounts, setAmounts] = useState({
    cost: String(product?.cost ?? 0),
    price: String(product?.price ?? 0),
    shipping: String(product?.shipping ?? 0),
  })
  const values = {
    cost: Number(amounts.cost),
    price: Number(amounts.price),
    shipping: Number(amounts.shipping),
  }

  const amountField = (label: string, name: keyof typeof amounts) => (
    <Field
      label={label}
      name={name}
      type="number"
      min="0"
      step="0.01"
      required
      value={amounts[name]}
      onChange={(e) => setAmounts({ ...amounts, [name]: e.target.value })}
    />
  )

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = { ...formValues(e.currentTarget), create: product ? '' : '1' }
    const operation = { type: 'product-save', id: id ?? newId, rev, values: form } as const
    if (await submit(operation, 'Producto actualizado y costos comparados.')) closeOverlay()
  }

  return (
    <Panel
      title={product ? 'Editar producto y costos' : 'Nuevo producto'}
      subtitle={product ? `${product.sku} · ${product.supplier}` : 'Registro de catálogo de Compras'}
    >
      <form onSubmit={onSubmit}>
        <div className="formgrid">
          <Field label="SKU" name="sku" required defaultValue={product?.sku} />
          <Field label="Nombre del producto" name="name" required defaultValue={product?.name} />
          <Field label="Categoría" name="cat" defaultValue={product?.cat} />
          <SelectField
            label="Proveedor"
            name="supplier"
            options={db.suppliers.map((s) => s.name)}
            defaultValue={product?.supplier}
          />
          {amountField('Costo de compra ($)', 'cost')}
          {amountField('Precio de venta ($)', 'price')}
          {amountField('Costo de envío por unidad ($)', 'shipping')}
          <Field
            label="Disponibilidad proveedor"
            name="stock"
            type="number"
            min="0"
            step="1"
            defaultValue={product?.stock ?? 0}
          />
        </div>
        <div className="callout neutral gap">
          Costo total estimado: {money(values.cost + values.shipping)} · Margen: {num(margin(values))}%
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit" disabled={busy} icon="check">
            Guardar actualización
          </Button>
        </div>
      </form>
      {history.length > 0 && (
        <PanelSection title="Historial de cambios">
          <DataTable
            heads={['Fecha', 'Costo anterior', 'Costo nuevo', 'Envío', 'Precio']}
            rows={[...history].reverse().map((h, i) => ({
              key: i,
              cells: [
                dateLabel(h.at),
                money(h.old.cost),
                money(h.new.cost),
                money(h.new.shipping),
                money(h.new.price),
              ],
            }))}
          />
        </PanelSection>
      )}
    </Panel>
  )
}
