import { OpenButton } from '../components/shared/Access'
import { CostAlertsTable } from '../components/shared/CostAlertsTable'
import { ProviderRequestsTable } from '../components/shared/ProviderRequestsTable'
import { Button, Card, DataTable, Flag, Icon, Metric, PageTitle, RowLine } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { isStale, templateCsv } from '../services/catalog'
import type { CostAlert } from '../types'
import { dateLabel } from '../utils/dates'
import { download } from '../utils/files'

const isRelevant = (a: CostAlert, threshold: number) =>
  a.old === 0 ? a.new > 0 : Math.abs(((a.new - a.old) / a.old) * 100) >= threshold

export function CatalogUpdatesPage() {
  const { db, notify, openOverlay } = useErp()
  const { busy, submit } = useOperation(notify)
  const { products, settings } = db
  const stale = products.filter((p) => isStale(p, settings.days))
  const pending = db.alerts.filter((a) => !a.read)
  const openImport = () => openOverlay({ type: 'import' })
  const reviewAll = () =>
    submit(
      { type: 'alert-read-all', id: 'alertas', values: {}, picked: pending.map((a) => a.id) },
      'Alertas revisadas.',
    )

  return (
    <>
      <PageTitle
        title="Actualización de costos"
        subtitle="Compras · Carga semanal, validación y control de cambios"
      >
        <OpenButton icon="mail" overlay={{ type: 'supplier-request' }}>
          Solicitar a proveedor
        </OpenButton>
        <Button variant="primary" icon="upload" onClick={openImport}>
          Importar catálogo
        </Button>
      </PageTitle>
      <div className="grid g4">
        <Metric
          label="Costos vigentes"
          value={products.length - stale.length}
          detail="Actualizados dentro del ciclo"
          icon="check"
        />
        <Metric label="Por actualizar" value={stale.length} detail={`Ciclo ${settings.days} días`} icon="clock" />
        <Metric label="Cambios pendientes" value={pending.length} detail="Compra y envío" icon="warning" />
        <Metric
          label="Variaciones relevantes"
          value={pending.filter((a) => isRelevant(a, settings.threshold)).length}
          detail={`Umbral ${settings.threshold}%`}
          icon="chart"
        />
      </div>

      <div className="grid g2 gap">
        <Card title="Asistente de actualización">
          <div className="callout neutral">
            <Icon name="spark" /> <b>Validación asistida</b>
            <br />
            Compara SKU y proveedor, detecta cambios de costo y envío, duplicados y caídas de margen. Revisa el
            resultado antes de aplicar.
          </div>
          <div className="actions gap">
            <Button variant="primary" icon="upload" onClick={openImport}>
              Abrir importador
            </Button>
            <Button
              icon="download"
              onClick={() => download('plantilla-catalogo-proveedor.csv', templateCsv())}
            >
              Descargar plantilla
            </Button>
          </div>
          <p className="smallnote">
            En este prototipo la asistencia utiliza reglas locales; la conexión con un modelo de IA se implementará
            después.
          </p>
        </Card>
        <Card title="Proveedores por actualizar">
          {db.suppliers.map((s) => {
            const pendingCount = stale.filter((p) => p.supplier === s.name).length
            return (
              <RowLine
                key={s.name}
                label={
                  <>
                    <b>{s.name}</b>
                    <div className="secondary">
                      {products.filter((p) => p.supplier === s.name).length} productos
                    </div>
                  </>
                }
              >
                {pendingCount ? (
                  <OpenButton
                    variant="small"
                    icon="mail"
                    overlay={{ type: 'supplier-request', supplier: s.name }}
                  >
                    Solicitar ({pendingCount})
                  </OpenButton>
                ) : (
                  <Flag color="green">Vigente</Flag>
                )}
              </RowLine>
            )
          })}
        </Card>
      </div>

      <Card
        title="Alertas de cambios en costos"
        className="gap"
        action={
          <Button variant="small" disabled={busy} onClick={reviewAll}>
            Marcar revisadas
          </Button>
        }
      >
        <CostAlertsTable />
      </Card>
      <Card title="Historial de importaciones" className="gap">
        <DataTable
          heads={['Fecha', 'Archivo / origen', 'Actualizados', 'Nuevos', 'Cambios de costo']}
          rows={db.batches.map((b) => ({
            key: b.id,
            cells: [dateLabel(b.date), b.source, b.updated, b.added, b.changes],
          }))}
        />
      </Card>
      <Card title="Solicitudes de actualización a proveedores" className="gap">
        <ProviderRequestsTable heads={['Proveedor', 'Fecha', 'Fecha límite', 'Productos', 'Estado']} />
      </Card>
    </>
  )
}
