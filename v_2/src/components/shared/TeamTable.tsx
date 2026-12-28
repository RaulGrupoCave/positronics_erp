import { useErp } from '../../context/ErpContext'
import { reqStats } from '../../services/requirements'
import type { User } from '../../types'
import { initials } from '../../utils/format'
import { DataTable, Flag } from '../ui'

export function TeamTable({ members }: { members: User[] }) {
  const { db } = useErp()
  return (
    <DataTable
      heads={['Colaborador', 'Gerencia', 'Requerimientos activos', 'Atrasados', 'Cerrados']}
      rows={members.map(({ name, department, position }) => {
        const stats = reqStats(db.requests.filter((r) => r.owner === name))
        return {
          key: name,
          cells: [
            <div className="person">
              <div className="avatar">{initials(name)}</div>
              <div>
                <b>{name}</b>
                <div className="subcell">{position}</div>
              </div>
            </div>,
            department,
            stats.active,
            <Flag color={stats.late ? 'red' : 'green'}>{stats.late}</Flag>,
            stats.done,
          ],
        }
      })}
    />
  )
}
