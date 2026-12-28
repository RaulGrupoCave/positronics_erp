import { useState } from 'react'
import { GoButton, OpenButton } from '../components/shared/Access'
import { ProductTable } from '../components/shared/ProductTable'
import { Button, Metric, PageTitle, SearchBox } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { canSeeCosts } from '../services/permissions'
import { catalogCsv, isStale, margin } from '../services/catalog'
import { download } from '../utils/files'
import { matches, unique } from '../utils/format'

export function ProductsPage() {
  const { db, user } = useErp()
  const showCosts = canSeeCosts(user)
  const { products, settings } = db
  const [search, setSearch] = useState('')
  const [supplier, setSupplier] = useState('Todos')
  const [alert, setAlert] = useState('Todos')

  const stale = products.filter((p) => isStale(p, settings.days))
  const lowMargin = products.filter((p) => margin(p) < settings.margin)
  const byAlert = alert === 'Por actualizar' ? stale : alert === 'Margen bajo' ? lowMargin : products
  const visible = byAlert.filter(
    (p) =>
      (supplier === 'Todos' || p.supplier === supplier) && matches(search, p.name, p.sku, p.supplier, p.cat),
  )
  const supplierNames = unique([...db.suppliers.map((s) => s.name), ...products.map((p) => p.supplier)])

  return (
    <>
      <PageTitle title="Productos y catálogo" subtitle="Catálogo maestro · Responsable de costos: Compras">
        <GoButton icon="upload" to="catalogUpdates">
          Actualizar catálogo
        </GoButton>
        <OpenButton variant="primary" icon="plus" overlay={{ type: 'product' }}>
          Nuevo producto
        </OpenButton>
      </PageTitle>
      <div className="grid g4">
        <Metric
          label="Productos / ofertas"
          value={products.length}
          detail="Registros por SKU y proveedor"
          icon="package"
        />
        <Metric
          label="Costos por actualizar"
          value={stale.length}
          detail={`Más de ${settings.days} días sin validar`}
          icon="clock"
        />
        {showCosts && (
          <>
            <Metric
              label="Cambios de costo"
              value={db.alerts.filter((a) => !a.read).length}
              detail="Alertas por revisar"
              icon="warning"
            />
            <Metric label="Margen bajo" value={lowMargin.length} detail={`Umbral ${settings.margin}%`} icon="pie" />
          </>
        )}
      </div>
      <div className="card gap">
        <div className="filters">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Buscar SKU, producto o proveedor"
            label="Buscar producto"
          />
          <select aria-label="Proveedor" value={supplier} onChange={(e) => setSupplier(e.target.value)}>
            {['Todos', ...supplierNames].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <select aria-label="Vigencia de costo" value={alert} onChange={(e) => setAlert(e.target.value)}>
            <option>Todos</option>
            <option>Por actualizar</option>
            {showCosts && <option>Margen bajo</option>}
          </select>
          {showCosts && (
            <Button
              variant="small"
              icon="download"
              onClick={() => download('posi-catalogo-interno.csv', catalogCsv(products))}
            >
              Exportar catálogo
            </Button>
          )}
        </div>
        <ProductTable products={visible} />
        <p className="smallnote">
          Disponibilidad informada por el proveedor; no representa inventario propio. El envío unitario es estimado
          y se valida según destino y pedido.
        </p>
      </div>
    </>
  )
}
