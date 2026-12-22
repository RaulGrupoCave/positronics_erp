import { useErp } from '../../context/ErpContext'
import { isStale, margin } from '../../services/catalog'
import type { Product } from '../../types'
import { dateLabel } from '../../utils/dates'
import { money, num } from '../../utils/format'
import { Button, DataTable, Flag, MainCell } from '../ui'

export function ProductTable({ products }: { products: Product[] }) {
  const { db, openOverlay } = useErp()
  return (
    <DataTable
      heads={[
        'Producto / SKU',
        'Proveedor',
        'Costo compra',
        'Envío / unidad',
        'Precio venta',
        'Margen estimado',
        'Disponibilidad',
        'Actualizado',
        '',
      ]}
      rows={products.map((p) => {
        const stale = isStale(p, db.settings.days)
        return {
          key: p.id,
          cells: [
            <MainCell title={p.name} detail={`${p.sku} · ${p.cat || 'Sin categoría'}`} />,
            p.supplier,
            <span className="number">{money(p.cost)}</span>,
            money(p.shipping),
            money(p.price),
            <Flag color={margin(p) < db.settings.margin ? 'red' : 'green'}>{num(margin(p))}%</Flag>,
            p.stock ?? 'Por confirmar',
            <Flag color={stale ? 'yellow' : undefined}>
              {dateLabel(p.last)}
              {stale && ' · vencido'}
            </Flag>,
            <Button variant="small" icon="edit" onClick={() => openOverlay({ type: 'product', id: p.id })}>
              Editar
            </Button>,
          ],
        }
      })}
    />
  )
}
