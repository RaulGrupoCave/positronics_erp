import type { SubmitEvent } from 'react'
import { Button, Card, Field, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useSession } from '../context/SessionContext'
import { needCoordinator } from '../services/permissions'
import { download } from '../utils/files'
import { formValues } from '../utils/forms'

export function SettingsPage() {
  const { db, save, resetDatabase } = useErp()
  const { demo } = useSession()

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { days, threshold, margin } = formValues(e.currentTarget)
    save(needCoordinator, (draft) => {
      draft.settings = { days: Number(days), threshold: Number(threshold), margin: Number(margin) }
    }, 'Parámetros guardados.')
  }

  const onReset = () => {
    if (window.confirm('¿Restablecer los datos de demostración? Se perderán tus cambios locales.')) resetDatabase()
  }

  return (
    <>
      <PageTitle title="Configuraciones" subtitle="Parámetros de seguimiento y actualización" />
      <Card title="Reglas de abastecimiento">
        <form onSubmit={onSubmit}>
          <div className="formgrid">
            <Field
              label="Ciclo de actualización (días)"
              name="days"
              type="number"
              min="1"
              required
              defaultValue={db.settings.days}
            />
            <Field
              label="Umbral de cambio relevante (%)"
              name="threshold"
              type="number"
              min="0"
              step="0.1"
              required
              defaultValue={db.settings.threshold}
            />
            <Field
              label="Margen mínimo estimado (%)"
              name="margin"
              type="number"
              min="0"
              max="100"
              step="0.1"
              required
              defaultValue={db.settings.margin}
            />
          </div>
          <div className="actions gap">
            <Button variant="primary" type="submit">
              Guardar parámetros
            </Button>
          </div>
        </form>
      </Card>
      <Card title="Estado de la plataforma" className="gap">
        {demo ? (
          <p className="callout neutral">
            Esta versión es un prototipo navegable con registros de ejemplo y almacenamiento local en el navegador.
            Todavía no dispone de una base de datos compartida, autenticación por colaborador, envíos automáticos ni
            integraciones reales. No introduzcas datos confidenciales de producción.
          </p>
        ) : (
          <p className="callout neutral">
            Versión de pruebas. Las cuentas, las ventas, los clientes, la facturación y los despachos están en el
            servidor y se comparten con tu equipo. Los requerimientos, los productos, los proveedores, Marketing y estos
            parámetros todavía se guardan solo en este navegador: no se comparten ni están protegidos. Los cobros, las
            facturas y los envíos siguen siendo simulados.
          </p>
        )}
        <div className="actions gap">
          <Button
            icon="download"
            onClick={() =>
              download(
                demo ? 'posi-erp-demo-respaldo.json' : 'posi-erp-respaldo.json',
                // El respaldo no incluye las cuentas de acceso.
                JSON.stringify(demo ? db : { ...db, users: [] }, null, 2),
                'application/json',
              )
            }
          >
            {demo ? 'Exportar respaldo de demo' : 'Exportar respaldo'}
          </Button>
          {demo && (
            <Button variant="danger" onClick={onReset}>
              Restablecer datos de ejemplo
            </Button>
          )}
        </div>
      </Card>
    </>
  )
}
