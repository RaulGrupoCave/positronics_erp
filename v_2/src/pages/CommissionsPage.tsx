import { Card, DataTable, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { SALE_STAGE } from '../data/constants'
import { confirmedSales, hasInvoice, netInvoice, netPaid } from '../services/sales'
import { assignableReps } from '../services/users'
import { money, sum, unique } from '../utils/format'

export function CommissionsPage() {
  const { db, user } = useErp()
  // Incluye a quien ya no es asesor activo pero tiene ventas a su nombre.
  const reps = unique([...assignableReps(db, user), ...db.sales.filter((s) => !s.cancelled).map((s) => s.owner)])
  return (
    <>
      <PageTitle title="Metas y comisiones" subtitle="Resultados por asesor · política de comisiones pendiente" />
      <Card title="Desempeño comercial">
        <DataTable
          heads={['Asesor', 'Cotizaciones', 'Confirmado', 'Facturas registradas (demo)', 'Cobro neto']}
          rows={reps.map((rep) => {
            const sales = db.sales.filter((s) => !s.cancelled && s.owner === rep)
            return {
              key: rep,
              cells: [
                rep,
                sales.filter((s) => s.stage === SALE_STAGE.quote).length,
                money(sum(confirmedSales(sales), (s) => s.amount)),
                money(sum(sales.filter(hasInvoice), netInvoice)),
                money(sum(sales, netPaid)),
              ],
            }
          })}
        />
      </Card>
    </>
  )
}
