import { useErp } from '../../context/ErpContext'
import { useOperation } from '../../context/useOperation'
import { money, num } from '../../utils/format'
import { Button, DataTable, Flag, MainCell } from '../ui'

export function CostAlertsTable() {
  const { db, notify } = useErp()
  const { busy, submit } = useOperation(notify)
  const markAsRead = (id: string) =>
    submit({ type: 'alert-read', id, values: {} }, 'Cambio marcado como revisado.')

  return (
    <DataTable
      heads={['Producto', 'Proveedor', 'Tipo', 'Costo anterior', 'Nuevo costo', 'Variación', 'Alerta']}
      rows={db.alerts.map((a) => {
        const delta = a.new - a.old
        return {
          key: a.id,
          cells: [
            <MainCell title={a.name} detail={a.sku} />,
            a.supplier,
            a.kind || 'Compra',
            money(a.old),
            money(a.new),
            <Flag color={delta > 0 ? 'red' : 'green'}>
              {(delta >= 0 ? '+' : '') + money(delta)}
              {a.old ? ` (${num((delta / a.old) * 100)}%)` : ''}
            </Flag>,
            a.read ? (
              <Flag color="green">Revisado</Flag>
            ) : (
              <Button variant="small" disabled={busy} onClick={() => markAsRead(a.id)}>
                Revisar
              </Button>
            ),
          ],
        }
      })}
    />
  )
}
