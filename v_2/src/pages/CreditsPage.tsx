import { Button, Card, DataTable, Flag, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { COMPANY } from '../data/constants'
import { creditAvailable, creditExposure, isCreditValid } from '../services/finance'
import { fullDateLabel } from '../utils/dates'
import { money } from '../utils/format'

export function CreditsPage() {
  const { db, openOverlay } = useErp()
  return (
    <>
      <PageTitle
        title="Créditos y cupos empresariales"
        subtitle="Evaluaciones y exposición por empresa · datos de prueba"
      />
      <Card title="Cuentas empresariales">
        <DataTable
          heads={['Empresa', 'Estado', 'Cupo', 'Utilizado', 'Disponible', 'Vigencia', '']}
          rows={db.customers
            .filter((c) => c.kind === COMPANY)
            .map((c) => ({
              key: c.id,
              cells: [
                c.name,
                <Flag color={isCreditValid(c) ? 'green' : 'yellow'}>{c.credit?.status ?? 'No solicitado'}</Flag>,
                money(c.credit?.limit ?? 0),
                money(creditExposure(db, c)),
                money(creditAvailable(db, c)),
                fullDateLabel(c.credit?.until),
                <Button variant="small" onClick={() => openOverlay({ type: 'credit-form', customerId: c.id })}>
                  Evaluar
                </Button>,
              ],
            }))}
        />
      </Card>
    </>
  )
}
