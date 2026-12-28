import { OpenButton } from '../components/shared/Access'
import { Card, DataTable, Flag, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { viewTitle } from '../data/navigation'
import { confirmedSales, hasInvoice, netPaid, saleBalance } from '../services/sales'
import { fullDateLabel } from '../utils/dates'
import { money } from '../utils/format'

export type BillingMode = 'finance' | 'receivables' | 'conciliation'

/** Factura, cobro neto y saldo de cada venta confirmada. */
export function BillingPage({ mode }: { mode: BillingMode }) {
  const { db } = useErp()
  return (
    <>
      <PageTitle
        title={viewTitle(mode)}
        subtitle="Registros de prueba vinculados al flujo maestro · integraciones pendientes"
      />
      <Card title={mode === 'conciliation' ? 'Cobros conciliados de prueba' : 'Facturación y saldos'}>
        <DataTable
          heads={[
            'Expediente',
            'Cliente',
            'Modalidad',
            'Factura (demo)',
            'Cobrado neto',
            'Saldo',
            'Vencimiento',
            '',
          ]}
          rows={confirmedSales(db.sales).map((s) => ({
            key: s.id,
            cells: [
              s.id,
              s.client,
              s.finance.mode,
              <Flag color={hasInvoice(s) ? 'green' : 'yellow'}>{s.invoice?.status ?? 'No registrada'}</Flag>,
              money(netPaid(s)),
              money(saleBalance(s)),
              fullDateLabel(s.finance.due),
              <OpenButton variant="small" overlay={{ type: 'sale-detail', id: s.id }}>
                Abrir
              </OpenButton>,
            ],
          }))}
        />
      </Card>
    </>
  )
}
