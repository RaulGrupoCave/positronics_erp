import { useErp } from '../../context/ErpContext'
import type { TeamMember } from '../../data/constants'
import { reqStats } from '../../services/requirements'
import { DataTable, Flag } from '../ui'

const initials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')

export function TeamTable({ members }: { members: TeamMember[] }) {
  const { db } = useErp()
  return (
    <DataTable
      heads={['Colaborador', 'Gerencia', 'Requerimientos activos', 'Atrasados', 'Cerrados']}
      rows={members.map(({ name, department, role }) => {
        const stats = reqStats(db.requests.filter((r) => r.owner === name))
        return {
          key: name,
          cells: [
            <div className="person">
              <div className="avatar">{initials(name)}</div>
              <div>
                <b>{name}</b>
                <div className="subcell">{role}</div>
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
