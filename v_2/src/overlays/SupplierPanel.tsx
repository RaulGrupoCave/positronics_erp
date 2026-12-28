import type { SubmitEvent } from 'react'
import { Button, Field, Panel, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { ROLE } from '../data/users'
import { need } from '../services/permissions'
import { normalize } from '../utils/format'
import { formValues } from '../utils/forms'

export function SupplierPanel({ name }: { name?: string }) {
  const { db, save, notify, closeOverlay } = useErp()
  const supplier = db.suppliers.find((s) => s.name === name)

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { name: newName, contact, email, phone, terms } = formValues(e.currentTarget)
    const next = { name: newName, contact, email, phone, terms }
    if (db.suppliers.some((s) => s.name !== name && normalize(s.name) === normalize(newName))) {
      notify('Ya existe este proveedor.')
      return
    }
    save(need(ROLE.purchases), (draft) => {
      if (!supplier) {
        draft.suppliers.push(next)
        return
      }
      draft.suppliers = draft.suppliers.map((s) => (s.name === name ? next : s))
      draft.products.forEach((p) => {
        if (p.supplier === name) p.supplier = newName
      })
    }, 'Proveedor guardado.')
    closeOverlay()
  }

  return (
    <Panel
      title={supplier ? 'Editar proveedor' : 'Nuevo proveedor'}
      subtitle="Identificación y datos de abastecimiento."
    >
      <form onSubmit={onSubmit}>
        <div className="formgrid">
          <Field label="Nombre" name="name" required defaultValue={supplier?.name} />
          <Field label="Contacto" name="contact" defaultValue={supplier?.contact} />
          <Field label="Correo" name="email" type="email" defaultValue={supplier?.email} />
          <Field label="Teléfono / WhatsApp" name="phone" defaultValue={supplier?.phone} />
          <TextAreaField label="Condiciones de compra" name="terms" defaultValue={supplier?.terms} />
        </div>
        <div className="actions gap">
          <Button variant="primary" type="submit">
            Guardar proveedor
          </Button>
        </div>
      </form>
    </Panel>
  )
}
