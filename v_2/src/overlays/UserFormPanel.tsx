import { useState, type SubmitEvent } from 'react'
import { Button, Field, Panel, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useSession } from '../context/SessionContext'
import { departments } from '../data/constants'
import { userRoles, userStatuses } from '../data/users'
import { saveRemoteUser } from '../services/api'
import { needCoordinator } from '../services/permissions'
import { openWork, salesReps, saveUser, userError } from '../services/users'
import type { User } from '../types'
import { PASSWORD_MIN, passwordError } from '../utils/credentials'
import { uid } from '../utils/format'
import { formValues } from '../utils/forms'

const UNAUTHORIZED = 401

export function UserFormPanel({ id }: { id?: string }) {
  const { db, user: me, save, refreshShared, quote, setQuote, closeOverlay } = useErp()
  const session = useSession()
  const { demo } = session
  const [active, inactive] = userStatuses(demo)
  const user = db.users.find((u) => u.id === id)
  const work = user && openWork(db, user.name)
  const isSelf = user?.id === me.id
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  /** Actualiza los datos de este navegador: la ficha en la demostración y el nombre del responsable. */
  const applyLocally = (next: User, message: string) => {
    save(needCoordinator, (draft) => saveUser(draft, next), message)
    // La cotización en curso no forma parte de los datos guardados: se ajusta aparte.
    if (user && quote.owner === user.name) {
      const available = next.active && next.department === 'Comercial'
      const other = salesReps(db).find((name) => name !== user.name)
      setQuote({ owner: available || quote.reviseId ? next.name : (other ?? next.name) })
    }
    closeOverlay()
  }

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const password = values.password ?? ''
    const next: User = {
      id: user?.id ?? uid('USR'),
      nationalId: values.nationalId.trim(),
      name: values.name.trim().replace(/\s+/g, ' '),
      email: values.email.trim(),
      department: values.department,
      role: values.role,
      position: values.position.trim(),
      active: values.status === active,
    }
    const problem = userError(db.users, next) || (password && passwordError(password, next.nationalId))
    if (problem) {
      setError(problem)
      return
    }
    if (demo) {
      applyLocally(next, 'Usuario (demo) guardado.')
      return
    }
    // El servidor vuelve a comprobar el permiso y las reglas, y asigna el identificador de la cuenta nueva.
    setBusy(true)
    const result = await saveRemoteUser(user ? next : { ...next, id: '' }, password)
    setBusy(false)
    if (!result.ok) {
      if (result.status === UNAUTHORIZED) void session.refresh()
      setError(result.error)
      return
    }
    session.setUsers(result.data.users)
    applyLocally(result.data.user, 'Usuario guardado.')
    // El servidor actualiza el responsable de las ventas y los clientes si cambió el nombre.
    void refreshShared()
  }

  return (
    <Panel
      title={user ? `Editar usuario${demo ? ' (demo)' : ''}` : `Nuevo usuario${demo ? ' (demo)' : ''}`}
      subtitle={
        demo
          ? 'Ficha del colaborador para asignarle ventas y requerimientos.'
          : 'Cuenta de acceso del colaborador. Entra con su cédula y su contraseña.'
      }
    >
      <form onSubmit={onSubmit}>
        {demo ? (
          <p className="callout neutral">
            Esta ficha no crea una cuenta de acceso ni pide contraseña. El rol decide qué se muestra al usar «Ver como…
            (demo)», pero no protege los datos. Usa únicamente datos de prueba.
          </p>
        ) : (
          <p className="callout neutral">
            La persona entrará con su número de cédula y la contraseña temporal que escribas aquí. Al ingresar por
            primera vez tendrá que cambiarla por una que solo ella conozca. Entrégasela en persona o por un medio
            seguro.
          </p>
        )}
        <div className="formgrid gap">
          <Field
            label="Número de cédula *"
            name="nationalId"
            required
            inputMode="numeric"
            maxLength={10}
            autoComplete="off"
            defaultValue={user?.nationalId}
          />
          <Field label="Nombre *" name="name" required maxLength={80} defaultValue={user?.name} />
          <Field label="Correo *" name="email" type="email" required maxLength={120} defaultValue={user?.email} />
          <SelectField label="Área *" name="department" options={departments} defaultValue={user?.department} />
          <SelectField
            label={demo ? 'Rol (demo) *' : 'Rol *'}
            name="role"
            options={userRoles}
            defaultValue={user?.role}
          />
          <Field label="Cargo (opcional)" name="position" maxLength={80} defaultValue={user?.position} />
          <SelectField
            label="Estado *"
            name="status"
            options={[active, inactive]}
            defaultValue={user && !user.active ? inactive : active}
          />
          {!demo && !isSelf && (
            <Field
              label={user ? 'Nueva contraseña temporal (opcional)' : `Contraseña temporal * (mínimo ${PASSWORD_MIN})`}
              name="password"
              type="password"
              required={!user}
              minLength={PASSWORD_MIN}
              autoComplete="new-password"
            />
          )}
        </div>
        {!demo && user && !isSelf && (
          <p className="smallnote">
            Deja la contraseña vacía para no cambiarla. Si escribes una, se cerrarán las sesiones abiertas de esta
            persona y se desbloqueará su cuenta. Si la desactivas, ya no podrá entrar.
          </p>
        )}
        {!demo && isSelf && (
          <p className="smallnote">Para cambiar tu propia contraseña usa «Cambiar contraseña», arriba.</p>
        )}
        {work && work.sales + work.requests > 0 && (
          <p className="smallnote">
            Trabajo abierto a su nombre: ventas, {work.sales}; requerimientos, {work.requests}. Si lo desactivas, lo
            conservará, pero dejará de aparecer en las listas para asignar trabajo nuevo.
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit" disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar usuario'}
          </Button>
        </div>
      </form>
    </Panel>
  )
}
