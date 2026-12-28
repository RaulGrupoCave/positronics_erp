import { useErp } from '../../context/ErpContext'

/** Cambia el usuario con el que se ve la demostración. No es un inicio de sesión. */
export function ViewAsBar() {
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
