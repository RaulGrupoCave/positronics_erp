import { Button, Card, DataTable, Flag, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { APPROVED, SALE_STAGE } from '../data/constants'
import { money } from '../utils/format'
import { saleBalance } from '../services/sales'

export function FinancialApprovalsPage() {
  const { db, openOverlay } = useErp()
  return (
    <>
      <PageTitle
        title="Aprobaciones financieras"
        subtitle="Registros de prueba vinculados al flujo maestro · integraciones pendientes"
      />
      <Card title="Operaciones y condiciones">
        <DataTable
          heads={['Expediente', 'Cliente', 'Modalidad', 'Saldo', 'Aprobación', '']}
          rows={db.sales
            .filter((s) => !s.cancelled && s.stage >= SALE_STAGE.quote)
            .map((s) => ({
              key: s.id,
              cells: [
                s.id,
                s.client,
                s.finance.mode,
                money(saleBalance(s)),
                <Flag color={s.finance.status === APPROVED ? 'green' : 'yellow'}>{s.finance.status}</Flag>,
                <Button variant="small" onClick={() => openOverlay({ type: 'finance-form', saleId: s.id })}>
                  Revisar
                </Button>,
              ],
            }))}
        />
      </Card>
    </>
  )
}
