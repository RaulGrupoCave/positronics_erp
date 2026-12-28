import { useState } from 'react'
import { GoButton, OpenButton } from '../components/shared/Access'
import { SaleBoard } from '../components/crm/SaleBoard'
import { SaleCalendar } from '../components/crm/SaleCalendar'
import { SaleGantt } from '../components/crm/SaleGantt'
import { SaleTable } from '../components/shared/SaleTable'
import { FilterSelect, PageTitle, SearchBox, ViewTabs } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { channels, SALE_STAGE, stageRoles, stages } from '../data/constants'
import { crmViewOptions } from '../data/viewOptions'
import { assignableReps } from '../services/users'
import { matches, money, sum, unique } from '../utils/format'

export function CrmPage() {
  const { db, user, crmView, setCrmView } = useErp()
  const [search, setSearch] = useState('')
  const [stage, setStage] = useState(-1)
  const [role, setRole] = useState('Todos')
  const [channel, setChannel] = useState('Todos')
  const [owner, setOwner] = useState('Todos')

  const sales = db.sales.filter(
    (s) =>
      !s.cancelled &&
      (stage < 0 || s.stage === stage) &&
      (owner === 'Todos' || s.owner === owner) &&
      (channel === 'Todos' || s.channel === channel) &&
      (role === 'Todos' || stageRoles[s.stage] === role) &&
      matches(search, s.client, s.id, s.channel, s.owner),
  )
  const overview = [
    { label: 'Operaciones', value: sales.length },
    { label: 'Valor de operaciones', value: money(sum(sales, (s) => s.amount)) },
    {
      label: 'Confirmadas',
      value: money(
        sum(
          sales.filter((s) => s.stage >= SALE_STAGE.order),
          (s) => s.amount,
        ),
      ),
    },
    { label: 'Cobradas', value: money(sum(sales, (s) => s.paid)) },
  ]

  return (
    <>
      <PageTitle
        title="Flujo maestro de ventas"
        subtitle="14 etapas · una sola operación desde prospección hasta cierre · todos los canales"
      >
        <OpenButton variant="primary" icon="plus" overlay={{ type: 'sale-new' }}>
          Nuevo prospecto / venta
        </OpenButton>
        <GoButton icon="calculator" to="quote">
          Cotizador
        </GoButton>
      </PageTitle>

      <div className="crm-overview">
        {overview.map((item) => (
          <div key={item.label}>
            <span>{item.label}</span>
            <b>{item.value}</b>
          </div>
        ))}
      </div>

      <section className="card crm-card gap">
        <div className="crm-toolbar">
          <ViewTabs options={crmViewOptions} value={crmView} onChange={setCrmView} />
          <span className="secondary">
            {sales.length} {sales.length === 1 ? 'operación visible' : 'operaciones visibles'}
          </span>
        </div>
        <div className="crm-filters">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Cliente, operación o asesor"
            label="Buscar ventas"
          />
          <FilterSelect
            label="Etapa"
            value={String(stage)}
            options={[
              { value: '-1', label: 'Todas las etapas' },
              ...stages.map((name, i) => ({ value: String(i), label: name })),
            ]}
            onChange={(value) => setStage(Number(value))}
          />
          <FilterSelect
            label="Área responsable"
            value={role}
            options={['Todos', ...unique(stageRoles)]}
            onChange={setRole}
          />
          <FilterSelect label="Canal" value={channel} options={['Todos', ...channels]} onChange={setChannel} />
          <FilterSelect
            label="Asesor"
            value={owner}
            options={['Todos', ...unique([...assignableReps(db, user), ...db.sales.map((s) => s.owner)])]}
            onChange={setOwner}
          />
        </div>
        {crmView === 'kanban' && <SaleBoard sales={sales} stage={stage} role={role} />}
        {crmView === 'table' && <SaleTable sales={sales} showTarget />}
        {crmView === 'gantt' && <SaleGantt sales={sales} />}
        {crmView === 'calendar' && <SaleCalendar sales={sales} />}
      </section>
    </>
  )
}
