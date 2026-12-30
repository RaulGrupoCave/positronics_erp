import { useState, type SubmitEvent } from 'react'
import { Button, Field, Panel, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { uid } from '../utils/format'
import { formValues } from '../utils/forms'

export function SupplierPanel({ name }: { name?: string }) {
  const { db, closeOverlay } = useErp()
  const { error, busy, submit } = useOperation()
  // Se conserva el proveedor abierto aunque otra persona le cambie el nombre mientras tanto.
  const [supplier] = useState(() => db.suppliers.find((s) => s.name === name))
  const [newId] = useState(() => uid('PV'))

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = { ...formValues(e.currentTarget), create: supplier ? '' : '1' }
    const operation = { type: 'supplier-save', id: supplier?.id ?? newId, rev: supplier?.rev, values } as const
    if (await submit(operation, 'Proveedor guardado.')) closeOverlay()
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
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit" disabled={busy}>
            Guardar proveedor
          </Button>
        </div>
      </form>
    </Panel>
  )
}
