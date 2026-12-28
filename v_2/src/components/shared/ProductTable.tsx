import { useErp } from '../../context/ErpContext'
import { canSeeCosts, canSeePrices } from '../../services/permissions'
import { isStale, margin } from '../../services/catalog'
import type { Product } from '../../types'
import { dateLabel } from '../../utils/dates'
import { money, num } from '../../utils/format'
import { OpenButton } from './Access'
import { DataTable, Flag, MainCell } from '../ui'

export function ProductTable({ products }: { products: Product[] }) {
  const { db, user } = useErp()
  const showCosts = canSeeCosts(user)
  const showPrices = canSeePrices(user)
  return (
    <DataTable
      heads={[
        'Producto / SKU',
        'Proveedor',
        ...(showCosts ? ['Costo compra', 'Envío / unidad'] : []),
        ...(showPrices ? ['Precio venta'] : []),
        ...(showCosts ? ['Margen estimado'] : []),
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
            ...(showCosts ? [<span className="number">{money(p.cost)}</span>, money(p.shipping)] : []),
            ...(showPrices ? [money(p.price)] : []),
            ...(showCosts
              ? [<Flag color={margin(p) < db.settings.margin ? 'red' : 'green'}>{num(margin(p))}%</Flag>]
              : []),
            p.stock ?? 'Por confirmar',
            <Flag color={stale ? 'yellow' : undefined}>
              {dateLabel(p.last)}
              {stale && ' · vencido'}
            </Flag>,
            <OpenButton variant="small" icon="edit" overlay={{ type: 'product', id: p.id }}>
              Editar
            </OpenButton>,
          ],
        }
      })}
    />
  )
}
