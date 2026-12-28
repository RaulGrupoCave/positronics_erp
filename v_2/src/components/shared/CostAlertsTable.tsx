import { useErp } from '../../context/ErpContext'
import { ROLE } from '../../data/users'
import { need } from '../../services/permissions'
import { money, num } from '../../utils/format'
import { Button, DataTable, Flag, MainCell } from '../ui'

export function CostAlertsTable() {
  const { db, save } = useErp()
  const markAsRead = (id: string) =>
    save(need(ROLE.purchases), (draft) => {
      const alert = draft.alerts.find((a) => a.id === id)
      if (alert) alert.read = true
    }, 'Cambio marcado como revisado.')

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
              <Button variant="small" onClick={() => markAsRead(a.id)}>
                Revisar
              </Button>
            ),
          ],
        }
      })}
    />
  )
}
