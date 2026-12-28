import { useState } from 'react'
import { Button, Card, DataTable, FilterSelect, Flag, MainCell, PageTitle, SearchBox } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { departments } from '../data/constants'
import { permissionMatrix, USER_ACTIVE, USER_INACTIVE, userStatuses } from '../data/users'
import { matches } from '../utils/format'

export function RolesPage() {
  const { db, openOverlay } = useErp()
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('Todas')
  const [status, setStatus] = useState('Todos')

  const users = db.users.filter(
    (u) =>
      (department === 'Todas' || u.department === department) &&
      (status === 'Todos' || u.active === (status === USER_ACTIVE)) &&
      matches(search, u.name, u.email, u.role, u.position),
  )

  return (
    <>
      <PageTitle
        title="Usuarios y permisos"
        subtitle="Permisos de demostración · sin cuentas de acceso ni contraseñas"
      >
        <Button variant="primary" icon="plus" onClick={() => openOverlay({ type: 'user-form' })}>
          Nuevo usuario (demo)
        </Button>
      </PageTitle>
      <Card title="Usuarios (demo)">
        <div className="filters">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Nombre, correo, rol o cargo"
            label="Buscar usuarios"
          />
          <FilterSelect label="Área" value={department} options={['Todas', ...departments]} onChange={setDepartment} />
          <FilterSelect label="Estado" value={status} options={['Todos', ...userStatuses]} onChange={setStatus} />
        </div>
        <DataTable
          heads={['Usuario', 'Área', 'Rol (demo)', 'Estado', '']}
          rows={users.map((u) => ({
            key: u.id,
            cells: [
              <MainCell title={u.name} detail={[u.position, u.email].filter(Boolean).join(' · ')} />,
              u.department,
              u.role,
              <Flag color={u.active ? 'green' : undefined}>{u.active ? USER_ACTIVE : USER_INACTIVE}</Flag>,
              <Button
                variant="small"
                aria-label={`Editar a ${u.name}`}
                onClick={() => openOverlay({ type: 'user-form', id: u.id })}
              >
                Editar
              </Button>,
            ],
          }))}
        />
      </Card>
      <Card title="Permisos por rol (demo)" className="gap">
        <p className="callout neutral">
          Pruébalos con «Ver como… (demo)». Ordenan la demostración, pero no protegen los datos: están en el navegador y
          cualquiera puede cambiar de usuario.
        </p>
        <div className="gap">
          <DataTable
            heads={['Rol', 'Puede modificar', 'Puede aprobar', 'No ve']}
            rows={permissionMatrix.map((cells) => ({ key: cells[0], cells }))}
          />
        </div>
      </Card>
    </>
  )
}
