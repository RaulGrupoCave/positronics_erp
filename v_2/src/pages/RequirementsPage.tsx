import { useState } from 'react'
import { OpenButton } from '../components/shared/Access'
import { ReqBoard } from '../components/shared/ReqBoard'
import { ReqTable } from '../components/shared/ReqTable'
import {
  Card,
  DataTable,
  FilterSelect,
  Flag,
  Metric,
  PageTitle,
  SearchBox,
  ViewTabs,
} from '../components/ui'
import { useErp } from '../context/ErpContext'
import { departments } from '../data/constants'
import { reqViewOptions } from '../data/viewOptions'
import { isLate, isOpen, reqStats } from '../services/requirements'
import { visibleTeam } from '../services/users'
import type { ReqArea, Requirement } from '../types'
import { matches, num, unique } from '../utils/format'

interface RequirementsPageProps {
  /** Sin área muestra las solicitudes de todas las gerencias. */
  area?: ReqArea
  supportOnly?: boolean
}

const statusFilters: Record<string, (r: Requirement) => boolean> = {
  Todos: () => true,
  Activos: isOpen,
  Atrasados: isLate,
  Entregados: (r) => !isOpen(r),
}

function pageTitle(area?: ReqArea, supportOnly?: boolean) {
  if (!area) return 'Solicitudes transversales'
  if (supportOnly) return 'Soporte tecnológico'
  return `Flujo de requerimientos · ${area === 'Marketing' ? 'Marketing' : 'Tecnología y TIC'}`
}

export function RequirementsPage({ area, supportOnly = false }: RequirementsPageProps) {
  const { db, reqViews, setReqView } = useErp()
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('Todas')
  const [status, setStatus] = useState('Todos')
  const [type, setType] = useState('Todos')

  const all = db.requests.filter((r) => (!area || r.to === area) && (!supportOnly || r.type === 'Soporte'))
  const stats = reqStats(all)
  const visible = all.filter(
    (r) =>
      (from === 'Todas' || r.from === from) &&
      statusFilters[status](r) &&
      (type === 'Todos' || r.type === type) &&
      matches(search, r.title, r.from, r.to, r.owner, r.type, r.id),
  )
  const view = area ? reqViews[area] : 'table'

  return (
    <>
      <PageTitle
        title={pageTitle(area, supportOnly)}
        subtitle={
          area
            ? 'Medición permanente de plazos y productividad de la gerencia.'
            : 'Solicitudes de cualquier gerencia a cualquier otra gerencia.'
        }
      >
        <OpenButton variant="primary" icon="plus" overlay={{ type: 'req-new' }}>
          Nuevo requerimiento
        </OpenButton>
      </PageTitle>

      <div className="grid g4">
        <Metric label="Activos" value={num(stats.active)} detail="En el flujo de ejecución" icon="clipboard" />
        <Metric label="Atrasados" value={num(stats.late)} detail="Plazo vencido" icon="warning" />
        <Metric label="Por aprobar" value={num(stats.approval)} detail="Aprobación inicial o final" icon="check" />
        <Metric
          label="Entregas a tiempo"
          value={stats.onTime === null ? '—' : `${stats.onTime}%`}
          detail={`${stats.done} cerrados`}
          icon="clock"
        />
      </div>

      <div className="card gap">
        {area && (
          <div className="crm-toolbar">
            <ViewTabs options={reqViewOptions} value={view} onChange={(next) => setReqView(area, next)} />
            <span className="secondary">7 etapas · {visible.length} solicitudes</span>
          </div>
        )}
        <div className="filters">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Buscar requerimientos..."
            label="Buscar requerimientos"
          />
          <FilterSelect label="Solicitante" value={from} options={['Todas', ...departments]} onChange={setFrom} />
          <FilterSelect label="Estado" value={status} options={Object.keys(statusFilters)} onChange={setStatus} />
          <FilterSelect
            label="Tipo"
            value={type}
            options={['Todos', ...unique(all.map((r) => r.type).filter(Boolean))]}
            onChange={setType}
          />
        </div>
        {view === 'kanban' ? <ReqBoard requests={visible} /> : <ReqTable requests={visible} />}
      </div>

      {area && (
        <Card title="Rendimiento por colaborador" className="gap">
          <DataTable
            heads={['Colaborador', 'Activos', 'Atrasados', 'Entregados', 'A tiempo', 'Duración promedio']}
            rows={visibleTeam(db)
              .filter((m) => m.department === area)
              .map(({ name }) => {
                const s = reqStats(all.filter((r) => r.owner === name))
                return {
                  key: name,
                  cells: [
                    name,
                    s.active,
                    <Flag color={s.late ? 'red' : 'green'}>{s.late}</Flag>,
                    s.done,
                    s.onTime === null ? '—' : `${s.onTime}%`,
                    s.average === null ? '—' : `${num(s.average)} días`,
                  ],
                }
              })}
          />
        </Card>
      )}
    </>
  )
}
