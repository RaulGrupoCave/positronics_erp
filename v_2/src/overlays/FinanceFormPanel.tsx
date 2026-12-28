import { useState, type SubmitEvent } from 'react'
import { CustomerCard } from '../components/shared/CustomerCard'
import { Button, Field, Panel, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { billingOptions, financeStatuses, paymentModes } from '../data/constants'
import { applyFinance, financeError, isAgreementValid } from '../services/finance'
import { saleCustomer } from '../services/sales'
import type { Finance } from '../types'
import { round } from '../utils/format'
import { formValues } from '../utils/forms'

export function FinanceFormPanel({ saleId }: { saleId: string }) {
  const { db, save, openOverlay } = useErp()
  const [error, setError] = useState('')
  const sale = db.sales.find((s) => s.id === saleId)
  if (!sale) return null
  const { finance } = sale
  const customer = saleCustomer(db, sale)

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const next: Finance = {
      mode: values.mode,
      status: values.status,
      billing: values.billing,
      agreement: values.agreement,
      beneficiary: values.beneficiary.trim(),
      payer: values.payer.trim(),
      advance: round(Number(values.advance)),
      due: values.due,
      validUntil: values.validUntil,
      note: values.note.trim(),
      supply: !!values.supply,
      accepted: !!values.accepted,
    }
    const problem = financeError(db, sale, next)
    if (problem) {
      setError(problem)
      return
    }
    save((draft) => {
      const target = draft.sales.find((s) => s.id === saleId)
      if (target) applyFinance(target, next, saleCustomer(draft, target))
    }, 'Condiciones guardadas.')
    openOverlay({ type: 'sale-detail', id: saleId })
  }

  return (
    <Panel title="Condiciones comerciales y financieras" subtitle={`${sale.id} · ${sale.client}`}>
      {customer ? (
        <form onSubmit={onSubmit}>
          <div className="formgrid">
            <SelectField label="Modalidad de pago" name="mode" options={paymentModes} defaultValue={finance.mode} />
            <SelectField
              label="Estado de aprobación"
              name="status"
              options={financeStatuses}
              defaultValue={finance.status}
            />
            <SelectField label="Facturación" name="billing" options={billingOptions} defaultValue={finance.billing} />
            <label className="field">
              <span>Convenio asociado</span>
              <select name="agreement" defaultValue={finance.agreement}>
                <option value="">Sin convenio</option>
                {db.agreements.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                    {isAgreementValid(a) ? '' : ' (no vigente)'}
                  </option>
                ))}
              </select>
            </label>
            <Field
              label="Beneficiario / contacto (si aplica)"
              name="beneficiary"
              defaultValue={finance.beneficiary}
            />
            <Field label="Responsable de pago (si aplica)" name="payer" defaultValue={finance.payer} />
            <Field
              label="Anticipo mínimo autorizado USD"
              name="advance"
              type="number"
              min="0"
              step="0.01"
              defaultValue={finance.advance ?? 0}
            />
            <Field label="Vencimiento del saldo" name="due" type="date" defaultValue={finance.due} />
            <Field
              label="Vigencia de cotización"
              name="validUntil"
              type="date"
              defaultValue={finance.validUntil}
            />
            <Field
              label="Condiciones y autorización / evidencia *"
              name="note"
              required
              defaultValue={finance.note}
            />
          </div>
          <label className="check-field gap">
            <input type="checkbox" name="supply" defaultChecked={finance.supply} />
            Disponibilidad, costo, margen y tiempo de entrega verificados por Compras (demo)
          </label>
          <label className="check-field gap">
            <input type="checkbox" name="accepted" defaultChecked={finance.accepted} />
            Cliente aceptó valor y versión vigentes (registro demo)
          </label>
          <p className="smallnote">
            Si apruebas un crédito sin vencimiento, se usará hoy más los días de plazo del cliente. La aprobación es
            una simulación: aún no existe autorización por usuario.
          </p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="actions gap">
            <Button variant="primary" type="submit">
              Guardar condiciones
            </Button>
            <Button onClick={() => openOverlay({ type: 'sale-detail', id: saleId })}>Volver al expediente</Button>
          </div>
        </form>
      ) : (
        <>
          <CustomerCard />
          <div className="actions gap">
            <Button variant="primary" onClick={() => openOverlay({ type: 'customer-link', saleId })}>
              Vincular o registrar cliente
            </Button>
          </div>
        </>
      )}
    </Panel>
  )
}
