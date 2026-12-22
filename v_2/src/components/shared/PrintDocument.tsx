import type { Sale, SaleDoc } from '../../types'
import { money, sum } from '../../utils/format'
import { DataTable } from '../ui'

/** Documento de demostración que solo se muestra al imprimir. */
export function PrintDocument({ sale, doc }: { sale: Sale; doc: SaleDoc }) {
  const isDispatch = /despacho|nota de entrega/i.test(doc.name)
  const isSupplierOrder = /orden de pedido/i.test(doc.name)
  const supplier = isSupplierOrder ? doc.name.split(' · ')[1] : ''
  const lines = sale.lines.filter((l) => !supplier || l.supplier === supplier)

  const table = isDispatch ? (
    <DataTable heads={['Producto', 'Cant.']} rows={lines.map((l, i) => ({ key: i, cells: [l.name, l.qty] }))} />
  ) : isSupplierOrder ? (
    <DataTable
      heads={['Producto', 'Cant.', 'Costo de compra', 'Total compra']}
      rows={lines.map((l, i) => ({ key: i, cells: [l.name, l.qty, money(l.cost), money(l.qty * l.cost)] }))}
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
            : `Cliente: ${sale.client} · ${sale.channel}`}
        </p>
        <hr />
        <h3>Productos</h3>
        {lines.length ? table : <p>Detalle referencial de operación.</p>}
        {isSupplierOrder && <h2>Total de compra: {money(sum(lines, (l) => l.qty * l.cost))}</h2>}
        {!isSupplierOrder && !isDispatch && <h2>Valor referencial: {money(sale.amount)}</h2>}
        <p>No constituye documento tributario.</p>
      </div>
    </div>
  )
}
