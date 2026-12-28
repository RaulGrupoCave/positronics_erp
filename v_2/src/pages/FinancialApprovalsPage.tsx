import { OpenButton } from '../components/shared/Access'
import { Card, DataTable, Flag, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { APPROVED, SALE_STAGE } from '../data/constants'
import { saleBalance } from '../services/sales'
import { money } from '../utils/format'

export function FinancialApprovalsPage() {
  const { db } = useErp()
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
                <OpenButton variant="small" overlay={{ type: 'finance-form', saleId: s.id }}>
                  Revisar
                </OpenButton>,
              ],
            }))}
        />
      </Card>
    </>
  )
}
