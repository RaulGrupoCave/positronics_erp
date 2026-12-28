import { useState, type SubmitEvent } from 'react'
import { Button, DataTable, Field, Panel, PanelSection, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { ROLE } from '../data/users'
import { need } from '../services/permissions'
import { margin, saveProduct } from '../services/catalog'
import type { Product } from '../types'
import { dateLabel, iso } from '../utils/dates'
import { money, normalize, num, uid } from '../utils/format'
import { formValues } from '../utils/forms'

export function ProductPanel({ id }: { id?: string }) {
  const { db, save, notify, closeOverlay } = useErp()
  const product = db.products.find((p) => p.id === id)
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

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { sku, name, cat, supplier, stock } = formValues(e.currentTarget)
    const duplicated = db.products.some(
      (p) =>
        p.id !== id && normalize(p.sku) === normalize(sku) && normalize(p.supplier) === normalize(supplier),
    )
    if (duplicated) {
      notify('Ya existe ese SKU para este proveedor.')
      return
    }
    const next: Product = {
      id: product?.id ?? uid('PR'),
      sku: sku.trim(),
      name: name.trim(),
      cat,
      supplier,
      ...values,
      stock: Number(stock) || 0,
      last: iso(),
      history,
    }
    save(need(ROLE.purchases), (draft) => saveProduct(draft, next, product), 'Producto actualizado y costos comparados.')
    closeOverlay()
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
        <div className="actions gap">
          <Button variant="primary" type="submit" icon="check">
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
