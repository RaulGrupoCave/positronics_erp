import { useErp } from '../../context/ErpContext'
import { UNASSIGNED } from '../../data/constants'
import type { Requirement } from '../../types'
import { dateLabel } from '../../utils/dates'
import { DataTable, LinkButton } from '../ui'
import { ReqStatus } from './ReqStatus'

export function ReqTable({ requests }: { requests: Requirement[] }) {
  const { openOverlay } = useErp()
  return (
    <DataTable
      heads={['Requerimiento', 'Origen / destino', 'Responsable', 'Deadline', 'Estado']}
      rows={requests.map((r) => ({
        key: r.id,
        cells: [
          <>
            <LinkButton onClick={() => openOverlay({ type: 'req-detail', id: r.id })}>{r.title}</LinkButton>
            <div className="subcell">
              {r.id} · {r.type}
            </div>
          </>,
          `${r.from} → ${r.to}`,
          r.owner || UNASSIGNED,
          dateLabel(r.due),
          <ReqStatus request={r} />,
        ],
      }))}
    />
  )
}
