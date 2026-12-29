import { useState, type SubmitEvent } from 'react'
import { Button, Field, Panel, PanelSection, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { COMPANY, customerKinds, ID_TYPE, idTypes } from '../data/constants'
import { ROLE } from '../data/users'
import { need } from '../services/permissions'
import { customerError, customerFrom, isDuplicate } from '../services/customers'
import { addLog, canChangeCustomer, setCustomer } from '../services/sales'
import { salesReps } from '../services/users'
import type { Address, CustomerPrefill, CustomerReturn } from '../types'
import { autoAdvance } from '../services/stages'
import { formValues } from '../utils/forms'

function AddressFields({ prefix, address }: { prefix: string; address?: Address }) {
  return (
    <div className="formgrid">
      <Field label="País *" name={`${prefix}country`} required defaultValue={address?.country || 'Ecuador'} />
      <Field label="Provincia / estado *" name={`${prefix}province`} required defaultValue={address?.province} />
      <Field label="Ciudad / cantón *" name={`${prefix}city`} required defaultValue={address?.city} />
      <Field
        label="Calle principal, numeración e intersección *"
        name={`${prefix}street`}
        required
        maxLength={300}
        defaultValue={address?.street}
      />
      <Field label="Referencia (opcional)" name={`${prefix}reference`} defaultValue={address?.reference} />
      <Field label="Código postal (opcional)" name={`${prefix}postal`} defaultValue={address?.postal} />
    </div>
  )
}

interface CustomerFormPanelProps {
  id?: string
  prefill?: CustomerPrefill
  back?: CustomerReturn
}

export function CustomerFormPanel({ id, prefill, back }: CustomerFormPanelProps) {
  const { db, save, setQuote, notify, openOverlay, closeOverlay } = useErp()
  const customer = db.customers.find((c) => c.id === id)
  const [kind, setKind] = useState(customer?.kind ?? customerKinds[0])
  const [idType, setIdType] = useState<string>(customer?.idType ?? prefill?.idType ?? ID_TYPE.cedula)
  const [sameAddress, setSameAddress] = useState(customer?.sameAddress ?? true)
  const [error, setError] = useState('')

  const isCompany = kind === COMPANY
  const isNumeric = idType === ID_TYPE.ruc || idType === ID_TYPE.cedula

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const next = customerFrom(formValues(e.currentTarget), customer)
    const problem =
      customerError(next) || (isDuplicate(db, next) ? 'Ya existe un cliente con esta identificación.' : '')
    if (problem) {
      setError(problem)
      return
    }

    const sale = back?.to === 'sale' ? db.sales.find((s) => s.id === back.id) : undefined
    const canLink = !!sale && canChangeCustomer(sale)
    save(need(ROLE.sales), (draft) => {
      if (customer) draft.customers = draft.customers.map((c) => (c.id === next.id ? next : c))
      else draft.customers.unshift(next)
      const target = canLink && draft.sales.find((s) => s.id === sale.id)
      if (!target) return
      setCustomer(target, next)
      addLog(target, 'Ficha de cliente vinculada.')
      // La ficha puede ser lo único que faltaba para completar la etapa.
      autoAdvance(draft, target)
    }, 'Ficha completa guardada.')

    if (back?.to === 'quote') {
      setQuote({ customerId: next.id, taxId: next.taxId, owner: next.owner })
      closeOverlay()
    } else if (back?.to === 'sale-new') {
      openOverlay({ type: 'sale-new', customerId: next.id, draft: back.draft })
    } else if (canLink) {
      openOverlay({ type: 'sale-detail', id: sale.id })
    } else {
      if (sale) notify('Ficha guardada, pero el comprador del comprobante registrado no puede cambiarse.')
      openOverlay({ type: 'customer-detail', id: next.id })
    }
  }

  return (
    <Panel
      title={customer ? 'Editar ficha del cliente' : 'Registrar cliente'}
      subtitle="Base única para CRM, cotización, facturación y despacho."
    >
      <form onSubmit={onSubmit}>
        <p className="callout neutral">
          Prototipo local. Usa únicamente datos de prueba. Los campos con * son obligatorios; la validación de
          formato no verifica identidad ante el SRI.
        </p>
        <div className="formgrid gap">
          <SelectField
            label="Tipo de cliente *"
            name="kind"
            options={customerKinds}
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          />
          <label className="field">
            <span>Tipo de identificación fiscal *</span>
            <select name="idType" value={idType} onChange={(e) => setIdType(e.target.value)}>
              {Object.entries(idTypes).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <Field
            label="Número de identificación *"
            name="taxId"
            required
            autoComplete="off"
            inputMode={isNumeric ? 'numeric' : 'text'}
            maxLength={idType === ID_TYPE.ruc ? 13 : idType === ID_TYPE.cedula ? 10 : 20}
            defaultValue={customer?.taxId ?? prefill?.taxId}
          />
          <Field
            label="Nombres y apellidos / razón social *"
            name="name"
            required
            maxLength={300}
            defaultValue={customer?.name ?? prefill?.name}
          />
          <Field label="Correo de facturación *" name="email" type="email" required defaultValue={customer?.email} />
          <Field label="Teléfono / WhatsApp *" name="phone" type="tel" required defaultValue={customer?.phone} />
          <SelectField
            label="Asesor responsable *"
            name="owner"
            options={salesReps(db, customer?.owner)}
            defaultValue={customer?.owner}
          />
          <Field
            label={isCompany ? 'Contacto de empresa *' : 'Contacto de empresa (opcional)'}
            name="contact"
            required={isCompany}
            defaultValue={customer?.contact}
          />
          <Field label="Nombre comercial (opcional)" name="tradeName" defaultValue={customer?.tradeName} />
        </div>
        <PanelSection title="Dirección de facturación">
          <AddressFields prefix="bill_" address={customer?.billing} />
        </PanelSection>
        <PanelSection title="Dirección de entrega">
          <label className="check-field">
            <input
              type="checkbox"
              name="sameAddress"
              checked={sameAddress}
              onChange={(e) => setSameAddress(e.target.checked)}
            />
            Es la misma dirección de facturación
          </label>
          <fieldset className="plain-fieldset gap" disabled={sameAddress} hidden={sameAddress}>
            <AddressFields prefix="ship_" address={customer?.shipping} />
          </fieldset>
          <p className="smallnote">Si desmarcas la opción, completa la dirección de entrega independiente.</p>
        </PanelSection>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="actions gap">
          <Button variant="primary" type="submit">
            Guardar cliente
          </Button>
          {back?.to === 'sale-new' && (
            <Button onClick={() => openOverlay({ type: 'sale-new', draft: back.draft })}>Volver a la venta</Button>
          )}
        </div>
      </form>
    </Panel>
  )
}
