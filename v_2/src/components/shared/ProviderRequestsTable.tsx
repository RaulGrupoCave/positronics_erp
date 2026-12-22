import { useErp } from '../../context/ErpContext'
import { dateLabel } from '../../utils/dates'
import { DataTable, Flag } from '../ui'

export function ProviderRequestsTable({ heads }: { heads: string[] }) {
  const { db } = useErp()
  return (
    <DataTable
      heads={heads}
      rows={db.providerRequests.map((r) => ({
        key: r.id,
        cells: [
          r.supplier,
          dateLabel(r.created),
          dateLabel(r.due),
          r.count,
          <Flag color="yellow">{r.status}</Flag>,
        ],
      }))}
    />
  )
}
