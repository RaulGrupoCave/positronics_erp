import { useState, type SubmitEvent } from 'react'
import { Button, Field, Panel, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { departments } from '../data/constants'
import { USER_ACTIVE, USER_INACTIVE, userRoles, userStatuses } from '../data/users'
import { needCoordinator } from '../services/permissions'
import { openWork, salesReps, saveUser, userError } from '../services/users'
import type { User } from '../types'
import { uid } from '../utils/format'
import { formValues } from '../utils/forms'

export function UserFormPanel({ id }: { id?: string }) {
  const { db, save, quote, setQuote, closeOverlay } = useErp()
  const user = db.users.find((u) => u.id === id)
  const work = user && openWork(db, user.name)
  const [error, setError] = useState('')

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const next: User = {
      id: user?.id ?? uid('USR'),
      name: values.name.trim().replace(/\s+/g, ' '),
      email: values.email.trim(),
      department: values.department,
      role: values.role,
      position: values.position.trim(),
      active: values.status === USER_ACTIVE,
    }
    const problem = userError(db, next)
    if (problem) {
      setError(problem)
      return
    }
    save(needCoordinator, (draft) => saveUser(draft, next), 'Usuario (demo) guardado.')
    // La cotización en curso no forma parte de los datos guardados: se ajusta aparte.
    if (user && quote.owner === user.name) {
      const available = next.active && next.department === 'Comercial'
      const other = salesReps(db).find((name) => name !== user.name)
      setQuote({ owner: available || quote.reviseId ? next.name : (other ?? next.name) })
    }
    closeOverlay()
  }

  return (
    <Panel
      title={user ? 'Editar usuario (demo)' : 'Nuevo usuario (demo)'}
      subtitle="Ficha del colaborador para asignarle ventas y requerimientos."
    >
      <form onSubmit={onSubmit}>
        <p className="callout neutral">
          Esta ficha no crea una cuenta de acceso ni pide contraseña. El rol decide qué se muestra al usar «Ver como…
          (demo)», pero no protege los datos. Usa únicamente datos de prueba.
        </p>
        <div className="formgrid gap">
          <Field label="Nombre *" name="name" required maxLength={80} defaultValue={user?.name} />
          <Field label="Correo *" name="email" type="email" required maxLength={120} defaultValue={user?.email} />
          <SelectField label="Área *" name="department" options={departments} defaultValue={user?.department} />
          <SelectField label="Rol (demo) *" name="role" options={userRoles} defaultValue={user?.role} />
          <Field label="Cargo (opcional)" name="position" maxLength={80} defaultValue={user?.position} />
          <SelectField
            label="Estado *"
            name="status"
            options={userStatuses}
            defaultValue={user && !user.active ? USER_INACTIVE : USER_ACTIVE}
          />
        </div>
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
          <Button variant="primary" type="submit">
            Guardar usuario
          </Button>
        </div>
      </form>
    </Panel>
  )
}
