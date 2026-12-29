import { useErp } from '../../context/ErpContext'
import { useSession } from '../../context/SessionContext'
import { LinkButton } from '../ui'

/** Con cuenta real: quién ingresó y cómo salir. Avisa de lo que el servidor todavía no guarda. */
function SessionBar() {
  const { user, openOverlay } = useErp()
  const { signOut } = useSession()
  return (
    <div className="view-as session-bar">
      <strong>
        {user.name} · {user.role}
      </strong>
      <LinkButton onClick={() => openOverlay({ type: 'password-form' })}>Cambiar contraseña</LinkButton>
      <LinkButton onClick={() => void signOut()}>Cerrar sesión</LinkButton>
      <p>
        Versión de pruebas: las ventas, los clientes y el resto de los datos se guardan solo en este navegador y no se
        comparten todavía con otras personas.
      </p>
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
