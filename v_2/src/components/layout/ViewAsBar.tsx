import { useErp } from '../../context/ErpContext'
import { useSession } from '../../context/SessionContext'
import type { SyncState } from '../../context/useSharedData'
import { LinkButton } from '../ui'

const syncMessages: Record<SyncState, string> = {
  local: '',
  loading: 'Cargando las ventas y los clientes…',
  ready:
    'Versión de pruebas: las ventas, los clientes, la facturación y los despachos se comparten con tu equipo. ' +
    'Los requerimientos, los productos, los proveedores y Marketing todavía se guardan solo en este navegador.',
  failed: 'No se pudieron actualizar las ventas y los clientes: lo que ves puede no estar al día.',
}

/** Con cuenta real: quién ingresó, cómo salir y si los datos compartidos están al día. */
function SessionBar() {
  const { user, sync, refreshShared, openOverlay } = useErp()
  const { signOut } = useSession()
  return (
    <div className="view-as session-bar">
      <strong>
        {user.name} · {user.role}
      </strong>
      <LinkButton onClick={() => openOverlay({ type: 'password-form' })}>Cambiar contraseña</LinkButton>
      <LinkButton onClick={() => void signOut()}>Cerrar sesión</LinkButton>
      <p role="status">{syncMessages[sync]}</p>
      {sync === 'failed' && <LinkButton onClick={() => void refreshShared()}>Volver a intentar</LinkButton>}
    </div>
  )
}

/** Sin servidor (desarrollo en el equipo): cambia el usuario de la demostración. No es un inicio de sesión. */
function DemoBar() {
  const { allData, user, viewAs } = useErp()
  return (
    <div className="view-as">
      <label>
        <span>Ver como… (demo)</span>
        <select value={user.id} onChange={(e) => viewAs(e.target.value)}>
          {allData.users
            .filter((u) => u.active)
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.name === u.role ? u.name : `${u.name} · ${u.role}`}
              </option>
            ))}
        </select>
      </label>
      <p>Simulación sin contraseña: los permisos no protegen los datos. Cualquiera puede cambiar de usuario.</p>
    </div>
  )
}

export function ViewAsBar() {
  const { demo } = useSession()
  return demo ? <DemoBar /> : <SessionBar />
}
