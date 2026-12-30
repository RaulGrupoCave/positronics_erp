import type { SubmitEvent } from 'react'
import { Button, Card, Field, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { useSession } from '../context/SessionContext'
import { download } from '../utils/files'
import { formValues } from '../utils/forms'

export function SettingsPage() {
  const { db, resetDatabase, notify } = useErp()
  const { demo } = useSession()
  const { busy, submit } = useOperation(notify)

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    void submit({ type: 'settings-save', id: 'settings', rev: db.settings.rev, values }, 'Parámetros guardados.')
  }

  const onReset = () => {
    if (window.confirm('¿Restablecer los datos de demostración? Se perderán tus cambios locales.')) resetDatabase()
  }

  return (
    <>
      <PageTitle title="Configuraciones" subtitle="Parámetros de seguimiento y actualización" />
      <Card title="Reglas de abastecimiento">
        {/* La clave muestra los valores del servidor cuando llegan o si otra persona los cambia. */}
        <form key={db.settings.rev} onSubmit={onSubmit}>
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
            <Button variant="primary" type="submit" disabled={busy}>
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
            Versión de pruebas. Todos los datos están en el servidor y se comparten con tu equipo; en este equipo solo
            quedan preferencias de pantalla, como el tema. Los cobros, las facturas y los envíos siguen siendo simulados.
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
