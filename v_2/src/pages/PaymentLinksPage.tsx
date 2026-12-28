import { OpenButton } from '../components/shared/Access'
import { SaleTable } from '../components/shared/SaleTable'
import { Card, DataTable, Flag, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { SALE_STAGE } from '../data/constants'
import { LINK_PENDING } from '../services/sales'
import { fullDateLabel } from '../utils/dates'
import { money } from '../utils/format'

export function PaymentLinksPage() {
  const { db } = useErp()
  const sales = db.sales.filter((s) => !s.cancelled)
  return (
    <>
      <PageTitle
        title="Enlaces de pago"
        subtitle="Solicitudes de prueba · Kushki está pendiente de integración y no se cobra dinero"
      />
      <Card title="Solicitudes preparadas">
        <DataTable
          heads={['Expediente', 'Cliente', 'Concepto', 'Importe', 'Vence', 'Estado', '']}
          rows={sales.flatMap((s) =>
            s.links.map((l) => ({
              key: l.id,
              cells: [
                s.id,
                s.client,
                l.purpose,
                money(l.amount),
                fullDateLabel(l.until),
                <Flag color={l.status === LINK_PENDING ? 'yellow' : undefined}>{l.status}</Flag>,
                <OpenButton variant="small" overlay={{ type: 'sale-detail', id: s.id }}>
                  Abrir
                </OpenButton>,
              ],
            })),
          )}
        />
      </Card>
      <Card title="Preparar enlaces desde una operación" className="gap">
        <SaleTable sales={sales.filter((s) => s.stage >= SALE_STAGE.quote)} />
      </Card>
    </>
  )
}
