import { useErp } from '../../context/ErpContext'
import { stageRoles, stages } from '../../data/constants'
import { isClosed } from '../../services/sales'
import type { Sale } from '../../types'
import { dateLabel, iso } from '../../utils/dates'
import { money, sum } from '../../utils/format'
import { Flag } from '../ui'

function SaleCard({ sale }: { sale: Sale }) {
  const { openOverlay } = useErp()
  return (
    <button
      type="button"
      className="board-record"
      onClick={() => openOverlay({ type: 'sale-detail', id: sale.id })}
    >
      <div className="board-id">
        {sale.id} · {sale.channel}
      </div>
      <strong>{sale.client}</strong>
      <b className="board-money">{money(sale.amount)}</b>
      <div className="board-meta">
        <span>{sale.owner}</span>
        {sale.targetDate && !isClosed(sale) && (
          <Flag color={sale.targetDate < iso() ? 'red' : 'yellow'}>{dateLabel(sale.targetDate)}</Flag>
        )}
      </div>
    </button>
  )
}

interface SaleBoardProps {
  sales: Sale[]
  /** Índice de etapa filtrada; -1 muestra todas. */
  stage: number
  role: string
}

export function SaleBoard({ sales, stage, role }: SaleBoardProps) {
  const columns = stages
    .map((name, index) => ({ name, index, role: stageRoles[index] }))
    .filter((c) => (stage < 0 || c.index === stage) && (role === 'Todos' || c.role === role))

  if (!columns.length) return <div className="empty">Ninguna etapa corresponde a estos filtros.</div>

  return (
    <>
      <div className="kanban-scroll" aria-label="Tablero de etapas">
        <div className="kanban-board">
          {columns.map((column) => {
            const group = sales.filter((s) => s.stage === column.index)
            return (
              <section key={column.name} className="kanban-column">
                <div className="kanban-head">
                  <div className="board-stage-title">
                    <span>{column.name}</span>
                    <span className="board-count">{group.length}</span>
                  </div>
                  <div className="board-head-meta">
                    {column.role} · {money(sum(group, (s) => s.amount))}
                  </div>
                </div>
                <div className="kanban-records">
                  {group.map((s) => (
                    <SaleCard key={s.id} sale={s} />
                  ))}
                  {!group.length && <div className="board-empty">Sin operaciones</div>}
                </div>
              </section>
            )
          })}
        </div>
      </div>
      <p className="smallnote">
        Abre una tarjeta para revisar documentos y completar su etapa. Las aprobaciones y adjuntos se mantienen en
        el flujo.
      </p>
    </>
  )
}
