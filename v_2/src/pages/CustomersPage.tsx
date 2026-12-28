import { useState } from 'react'
import { OpenButton } from '../components/shared/Access'
import { Card, DataTable, Flag, MainCell, PageTitle, SearchBox } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { COMPANY } from '../data/constants'
import { customerError, taxIdLabel } from '../services/customers'
import { normalize } from '../utils/format'

export function CustomersPage({ corporate = false }: { corporate?: boolean }) {
  const { db } = useErp()
  const [search, setSearch] = useState('')
  const customers = db.customers.filter(
    (c) =>
      (!corporate || c.kind === COMPANY) &&
      normalize(`${c.name} ${c.taxId} ${c.email}`).includes(normalize(search)),
  )

  return (
    <>
      <PageTitle
        title={corporate ? 'Clientes corporativos' : 'Clientes'}
        subtitle="Ficha maestra de facturación y entrega · solo datos de prueba"
      >
        <OpenButton variant="primary" icon="plus" overlay={{ type: 'customer-form' }}>
          Nuevo cliente
        </OpenButton>
      </PageTitle>
      <Card title="Base de clientes">
        <div className="filters">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Nombre, RUC, cédula o correo"
            label="Buscar clientes por nombre, identificación o correo"
          />
        </div>
        <DataTable
          heads={['Cliente', 'Identificación', 'Correo', 'Asesor', 'Ficha', '']}
          rows={customers.map((c) => {
            const complete = !customerError(c)
            return {
              key: c.id,
              cells: [
                <MainCell title={c.name} detail={c.kind} />,
                taxIdLabel(c),
                c.email,
                c.owner,
                <Flag color={complete ? 'green' : 'red'}>{complete ? 'Completa' : 'Incompleta'}</Flag>,
                <OpenButton variant="small" overlay={{ type: 'customer-detail', id: c.id }}>
                  Abrir
                </OpenButton>,
              ],
            }
          })}
        />
      </Card>
    </>
  )
}
