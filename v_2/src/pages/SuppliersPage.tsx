import { ProviderRequestsTable } from '../components/shared/ProviderRequestsTable'
import { Button, Card, Flag, PageTitle, RowLine } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { isStale } from '../services/catalog'

export function SuppliersPage() {
  const { db, openOverlay } = useErp()
  return (
    <>
      <PageTitle title="Proveedores" subtitle="Abastecimiento de stock cero · Catálogo y actualización semanal">
        <Button variant="primary" icon="plus" onClick={() => openOverlay({ type: 'supplier' })}>
          Nuevo proveedor
        </Button>
      </PageTitle>
      <div className="grid g3">
        {db.suppliers.map((s) => {
          const products = db.products.filter((p) => p.supplier === s.name)
          const stale = products.filter((p) => isStale(p, db.settings.days)).length
          return (
            <Card key={s.name} title={s.name}>
              <p>{s.terms || 'Condiciones por definir'}</p>
              <RowLine label="Productos asociados">
                <b>{products.length}</b>
              </RowLine>
              <RowLine label="Fecha de actualización">
                {stale ? <Flag color="yellow">{stale} por actualizar</Flag> : <Flag color="green">Vigente</Flag>}
              </RowLine>
              <RowLine label="Correo">{s.email || 'No configurado'}</RowLine>
              <div className="actions gap">
                <Button
                  variant="primary"
                  icon="mail"
                  onClick={() => openOverlay({ type: 'supplier-request', supplier: s.name })}
                >
                  Enviar lista
                </Button>
                <Button icon="edit" onClick={() => openOverlay({ type: 'supplier', name: s.name })}>
                  Editar
                </Button>
              </div>
            </Card>
          )
        })}
      </div>
      <Card title="Solicitudes a proveedores" className="gap">
        <ProviderRequestsTable heads={['Proveedor', 'Solicitada', 'Fecha requerida', 'Productos', 'Estado']} />
      </Card>
    </>
  )
}
