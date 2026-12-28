import { AdjustmentFlag } from '../components/shared/AdjustmentFlag'
import { SaleTable } from '../components/shared/SaleTable'
import { Button, Card, DataTable, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { viewTitle } from '../data/navigation'
import { isReturn } from '../services/adjustments'
import { confirmedSales } from '../services/sales'
import { money } from '../utils/format'

/** Solicitudes de ajuste de todas las ventas, también de las canceladas. */
export function AdjustmentsPage({ mode }: { mode: 'adjustments' | 'returns' }) {
  const { db, openOverlay } = useErp()
  return (
    <>
      <PageTitle
        title={viewTitle(mode)}
        subtitle="Registros de prueba · no modifican comprobantes reales ni mueven dinero"
      />
      <Card title="Solicitudes de ajuste">
        <DataTable
          heads={['Expediente', 'Cliente', 'Tipo', 'Valor', 'Estado', '']}
          rows={db.sales.flatMap((s) =>
            s.adjustments
              .filter((a) => isReturn(a) === (mode === 'returns'))
              .map((a) => ({
                key: a.id,
                cells: [
                  s.id,
                  s.client,
                  a.type,
                  money(a.amount),
                  <AdjustmentFlag status={a.status} />,
                  <Button
                    variant="small"
                    onClick={() => openOverlay({ type: 'adjustment-detail', saleId: s.id, id: a.id })}
                  >
                    Revisar
                  </Button>,
                ],
              })),
          )}
        />
      </Card>
      <Card title="Solicitar desde una operación" className="gap">
        <SaleTable sales={confirmedSales(db.sales)} />
      </Card>
    </>
  )
}
