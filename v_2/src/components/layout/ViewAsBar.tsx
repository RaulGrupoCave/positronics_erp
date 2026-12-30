import { useState } from 'react'
import { useErp } from '../../context/ErpContext'
import { useSession } from '../../context/SessionContext'
import type { SyncState } from '../../context/useSharedData'
import { deleteOldData, loadOldData } from '../../services/storage'
import { download } from '../../utils/files'
import { LinkButton } from '../ui'

const syncMessages: Record<SyncState, string> = {
  local: '',
  loading: 'Cargando los datos…',
  ready:
    'Versión de pruebas: los datos se guardan en el servidor y se comparten con tu equipo. ' +
    'Los cobros, las facturas y los envíos son simulados.',
  failed: 'No se pudieron actualizar los datos: lo que ves puede no estar al día.',
}

/** Una versión anterior guardaba datos en el navegador. No se borran sin que la persona lo decida. */
function OldDataNotice() {
  const [data, setData] = useState(loadOldData)
  if (!data) return null
  const onDelete = () => {
    if (!window.confirm('¿Borrar los datos antiguos de este equipo? No están en el servidor y no se podrán recuperar.'))
      return
    deleteOldData()
    setData(null)
  }
  return (
    <>
      <p>Este equipo conserva datos de una versión anterior, que no están en el servidor.</p>
      <LinkButton onClick={() => download('posi-erp-datos-antiguos.json', data, 'application/json')}>
        Descargar copia
      </LinkButton>
      <LinkButton onClick={onDelete}>Borrar de este equipo</LinkButton>
    </>
  )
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
      <OldDataNotice />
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
