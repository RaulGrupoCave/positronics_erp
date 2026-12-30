import { useState } from 'react'
import { Button, Card, DataTable, FilterSelect, Flag, MainCell, PageTitle, SearchBox } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useSession } from '../context/SessionContext'
import { departments } from '../data/constants'
import { permissionMatrix, userStatuses } from '../data/users'
import { matches } from '../utils/format'

export function RolesPage() {
  const { db, openOverlay } = useErp()
  const { demo } = useSession()
  const mark = demo ? ' (demo)' : ''
  const [active, inactive] = userStatuses(demo)
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('Todas')
  const [status, setStatus] = useState('Todos')

  const users = db.users.filter(
    (u) =>
      (department === 'Todas' || u.department === department) &&
      (status === 'Todos' || u.active === (status === active)) &&
      matches(search, u.name, u.email, u.role, u.position, u.nationalId),
  )

  return (
    <>
      <PageTitle
        title="Usuarios y permisos"
        subtitle={
          demo
            ? 'Permisos de demostración · sin cuentas de acceso ni contraseñas'
            : 'Cuentas de acceso con cédula y contraseña'
        }
      >
        <Button variant="primary" icon="plus" onClick={() => openOverlay({ type: 'user-form' })}>
          Nuevo usuario{mark}
        </Button>
      </PageTitle>
      <Card title={`Usuarios${mark}`}>
        <div className="filters">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Nombre, cédula, correo, rol o cargo"
            label="Buscar usuarios"
          />
          <FilterSelect label="Área" value={department} options={['Todas', ...departments]} onChange={setDepartment} />
          <FilterSelect label="Estado" value={status} options={['Todos', active, inactive]} onChange={setStatus} />
        </div>
        <DataTable
          heads={['Usuario', 'Cédula', 'Área', `Rol${mark}`, 'Estado', '']}
          rows={users.map((u) => ({
            key: u.id,
            cells: [
              <MainCell title={u.name} detail={[u.position, u.email].filter(Boolean).join(' · ')} />,
              u.nationalId || '—',
              u.department,
              u.role,
              <Flag color={u.active ? 'green' : undefined}>{u.active ? active : inactive}</Flag>,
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
      <Card title={`Permisos por rol${mark}`} className="gap">
        {demo ? (
          <p className="callout neutral">
            Pruébalos con «Ver como… (demo)». Ordenan la demostración, pero no protegen los datos: están en el navegador
            y cualquiera puede cambiar de usuario.
          </p>
        ) : (
          <p className="callout neutral">
            El servidor comprueba quién entra, quién administra las cuentas y qué puede ver y hacer cada rol con las
            ventas, los clientes, la facturación y los despachos. En requerimientos, productos, proveedores y Marketing,
            los permisos todavía solo ordenan la pantalla: esos datos siguen en el navegador de cada persona.
          </p>
        )}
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
