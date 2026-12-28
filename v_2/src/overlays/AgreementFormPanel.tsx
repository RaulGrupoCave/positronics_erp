import { useState, type SubmitEvent } from 'react'
import { Button, Field, Panel, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { agreementStatuses, agreementTypes, COMPANY } from '../data/constants'
import { ROLE } from '../data/users'
import { need } from '../services/permissions'
import { agreementError } from '../services/finance'
import type { Agreement } from '../types'
import { uid } from '../utils/format'
import { formValues } from '../utils/forms'

export function AgreementFormPanel({ id }: { id?: string }) {
  const { db, save, closeOverlay } = useErp()
  const [error, setError] = useState('')
  const agreement = db.agreements.find((a) => a.id === id)
  const companies = db.customers.filter((c) => c.kind === COMPANY)

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const next: Agreement = {
      id: agreement?.id ?? uid('CON'),
      name: values.name.trim(),
      company: values.company,
      type: values.type,
      status: values.status,
      until: values.until,
      owner: values.owner.trim(),
      document: values.document.trim(),
      terms: values.terms.trim(),
      rules: values.rules.trim(),
    }
    const problem = agreementError(next)
    if (problem) {
      setError(problem)
      return
    }
    save(need(ROLE.finance), (draft) => {
      if (agreement) draft.agreements = draft.agreements.map((a) => (a.id === next.id ? next : a))
      else draft.agreements.unshift(next)
    }, 'Convenio guardado.')
    closeOverlay()
  }

  return (
    <Panel
      title={agreement ? 'Editar convenio' : 'Nuevo convenio'}
      subtitle="El comprador fiscal y el responsable de pago se registran por operación."
    >
      <form onSubmit={onSubmit}>
        {!companies.length && (
          <p className="callout">Registra primero la empresa en «Clientes corporativos».</p>
        )}
        <div className={companies.length ? 'formgrid' : 'formgrid gap'}>
          <Field label="Nombre del convenio *" name="name" required defaultValue={agreement?.name} />
          <label className="field">
            <span>Empresa patrocinadora *</span>
            <select name="company" required defaultValue={agreement?.company}>
              <option value="">Selecciona una empresa</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <SelectField label="Tipo *" name="type" options={agreementTypes} defaultValue={agreement?.type} />
          <SelectField label="Estado *" name="status" options={agreementStatuses} defaultValue={agreement?.status} />
          <Field label="Vigente hasta *" name="until" type="date" required defaultValue={agreement?.until} />
          <Field label="Responsable comercial *" name="owner" required defaultValue={agreement?.owner} />
          <Field
            label="Referencia del documento firmado *"
            name="document"
            required
            defaultValue={agreement?.document}
          />
          <Field
            label="Condiciones y responsable de pago *"
            name="terms"
            required
            defaultValue={agreement?.terms}
          />
          <TextAreaField
            label="Productos, precios, límites y elegibilidad"
            name="rules"
            defaultValue={agreement?.rules}
          />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit">
            Guardar convenio
          </Button>
        </div>
      </form>
    </Panel>
  )
}
