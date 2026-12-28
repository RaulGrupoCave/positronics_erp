import { Button, Card, DataTable, Flag, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { isAgreementValid, isExpired } from '../services/finance'
import { fullDateLabel } from '../utils/dates'

export function AgreementsPage() {
  const { db, openOverlay } = useErp()
  return (
    <>
      <PageTitle
        title="Convenios empresariales"
        subtitle="PosiEmpresa · condiciones y beneficiarios sin duplicar operaciones"
      >
        <Button variant="primary" icon="plus" onClick={() => openOverlay({ type: 'agreement-form' })}>
          Nuevo convenio
        </Button>
      </PageTitle>
      <Card title="Convenios registrados">
        <DataTable
          heads={['Convenio', 'Empresa patrocinadora', 'Tipo', 'Vigencia', 'Estado', '']}
          rows={db.agreements.map((a) => ({
            key: a.id,
            cells: [
              a.name,
              db.customers.find((c) => c.id === a.company)?.name ?? '—',
              a.type,
              fullDateLabel(a.until),
              <Flag color={isAgreementValid(a) ? 'green' : 'yellow'}>
                {isExpired(a.until) ? 'Vencido' : a.status}
              </Flag>,
              <Button variant="small" onClick={() => openOverlay({ type: 'agreement-form', id: a.id })}>
                Editar
              </Button>,
            ],
          }))}
        />
      </Card>
    </>
  )
}
