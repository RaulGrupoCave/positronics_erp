import { addressText, taxIdLabel } from '../../services/customers'
import { hasPendingCost } from '../../services/quotes'
import { documentData } from '../../services/sales'
import type { Customer, Sale, SaleDoc } from '../../types'
import { money, num, sum } from '../../utils/format'
import { DataTable } from '../ui'

const shippingText = (c: Customer) => addressText(c.sameAddress ? c.billing : c.shipping)

/** Documento de demostración que solo se muestra al imprimir. */
export function PrintDocument({ sale, doc }: { sale: Sale; doc: SaleDoc }) {
  const data = documentData(sale, doc)
  const isDispatch = /despacho|nota de entrega/i.test(doc.name)
  const isSupplierOrder = /orden de pedido/i.test(doc.name)
  const supplier = isSupplierOrder ? doc.name.split(' · ')[1] : ''
  const lines = data.lines.filter((l) => !supplier || l.supplier === supplier)
  const customer = isSupplierOrder ? undefined : data.customerSnapshot
  const totals = data.quoteTotals

  const table = isDispatch ? (
    <DataTable heads={['Producto', 'Cant.']} rows={lines.map((l, i) => ({ key: i, cells: [l.name, l.qty] }))} />
  ) : isSupplierOrder ? (
    <DataTable
      heads={['Producto', 'Cant.', 'Costo de compra', 'Total compra']}
      rows={lines.map((l, i) => ({ key: i, cells: [l.name, l.qty, ...(l.costPending ? ['Pendiente', 'Pendiente'] : [money(l.cost), money(l.qty * l.cost)])] }))}
    />
  ) : (
    <DataTable
      heads={['Producto', 'Cant.', 'Precio', 'Total']}
      rows={lines.map((l, i) => ({ key: i, cells: [l.name, l.qty, money(l.price), money(l.qty * l.price)] }))}
    />
  )

  return (
    <div className="print-area">
      <div className="print-document">
        <h1>posi. ERP</h1>
        <h2>{doc.name}</h2>
        <p>Documento de demostración · {sale.id}</p>
        <p>
          {isSupplierOrder
            ? `Proveedor: ${supplier || 'Por asignar'}`
            : `Cliente: ${data.client} · ${sale.channel}`}
        </p>
        {customer && isDispatch && (
          <p>
            Entrega: {shippingText(customer)} · {customer.phone}
          </p>
        )}
        {customer && !isDispatch && (
          <>
            <p>{taxIdLabel(customer)}</p>
            <p>Facturación: {addressText(customer.billing)}</p>
            <p>Entrega: {shippingText(customer)}</p>
            <p>Contacto: {[customer.contact, customer.email, customer.phone].filter(Boolean).join(' · ')}</p>
          </>
        )}
        <hr />
        <h3>Productos</h3>
        {lines.length ? table : <p>Detalle referencial de operación.</p>}
        {isSupplierOrder && <h2>Total de compra: {hasPendingCost(lines) ? 'Costo pendiente' : money(sum(lines, (l) => l.qty * l.cost))}</h2>}
        {!isSupplierOrder && !isDispatch && (
          <>
            {totals && (
              <p>
                Subtotal: {money(totals.subtotal)} · Descuento: {money(totals.discount)} · Envío:{' '}
                {money(totals.shipping)} · Impuesto ({num(totals.rate)} %): {money(totals.tax)}
              </p>
            )}
            <h2>Valor referencial: {money(data.amount)}</h2>
          </>
        )}
        <p>No constituye documento tributario.</p>
      </div>
    </div>
  )
}
