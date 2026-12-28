import { OpenButton } from '../components/shared/Access'
import { Card, DataTable, Flag, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { isAgreementValid, isExpired } from '../services/finance'
import { fullDateLabel } from '../utils/dates'

export function AgreementsPage() {
  const { db } = useErp()
  return (
    <>
      <PageTitle
        title="Convenios empresariales"
        subtitle="PosiEmpresa · condiciones y beneficiarios sin duplicar operaciones"
      >
        <OpenButton variant="primary" icon="plus" overlay={{ type: 'agreement-form' }}>
          Nuevo convenio
        </OpenButton>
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
              <OpenButton variant="small" overlay={{ type: 'agreement-form', id: a.id }}>
                Editar
              </OpenButton>,
            ],
          }))}
        />
      </Card>
    </>
  )
}
