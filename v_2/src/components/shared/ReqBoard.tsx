import { useErp } from '../../context/ErpContext'
import { reqStages, UNASSIGNED } from '../../data/constants'
import type { Requirement } from '../../types'
import { dateLabel } from '../../utils/dates'
import { ReqStatus } from './ReqStatus'

export function ReqBoard({ requests }: { requests: Requirement[] }) {
  const { openOverlay } = useErp()
  return (
    <div className="kanban-scroll">
      <div className="kanban-board req-board">
        {reqStages.map((label, i) => {
          const group = requests.filter((r) => r.stage === i)
          return (
            <section key={label} className="kanban-column">
              <div className="kanban-head">
                <div className="board-stage-title">
                  <span>{label}</span>
                  <span className="board-count">{group.length}</span>
                </div>
              </div>
              <div className="kanban-records">
                {group.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className="board-record"
                    onClick={() => openOverlay({ type: 'req-detail', id: r.id })}
                  >
                    <div className="board-id">
                      {r.id} · {r.from}
                    </div>
                    <strong>{r.title}</strong>
                    <div className="board-type">{r.type}</div>
                    <div className="board-meta">
                      <span>{r.owner || UNASSIGNED}</span>
                      <ReqStatus request={r} />
                    </div>
                    <div className="board-id">Vence: {dateLabel(r.due)}</div>
                  </button>
                ))}
                {!group.length && <div className="board-empty">Sin solicitudes</div>}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
