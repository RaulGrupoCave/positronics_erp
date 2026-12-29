import { stages } from '../../data/constants'
import type { SaleAlert } from '../../services/saleAlerts'
import { DataTable, Flag, MainCell } from '../ui'
import { OpenButton } from './Access'

/** Cotizaciones por vencer, ventas detenidas y posibles duplicados. */
export function SaleAlertsTable({ alerts }: { alerts: SaleAlert[] }) {
  if (!alerts.length) return <p className="secondary">No hay avisos de ventas.</p>
  return (
    <DataTable
      heads={['Aviso', 'Operación / Cliente', 'Detalle', '']}
      rows={alerts.map(({ kind, sale, message, urgent }) => ({
        key: `${kind}-${sale.id}`,
        cells: [
          <Flag color={urgent ? 'red' : 'yellow'}>{kind}</Flag>,
          <MainCell title={sale.client} detail={`${sale.id} · ${sale.owner} · ${stages[sale.stage]}`} />,
          message,
          <OpenButton variant="small" overlay={{ type: 'sale-detail', id: sale.id }}>
            Abrir
          </OpenButton>,
        ],
      }))}
    />
  )
}
