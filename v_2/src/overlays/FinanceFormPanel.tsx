import { useState, type SubmitEvent } from 'react'
import { CustomerCard } from '../components/shared/CustomerCard'
import { Button, Field, Panel, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { billingOptions, financeStatuses, paymentModes } from '../data/constants'
import { ROLE } from '../data/users'
import { need, needFinanceChange, statusAfterChange } from '../services/permissions'
import { applyFinance, financeError, isAgreementValid } from '../services/finance'
import { saleCustomer } from '../services/sales'
import { autoAdvance } from '../services/stages'
import type { Finance } from '../types'
import { round } from '../utils/format'
import { formValues } from '../utils/forms'

export function FinanceFormPanel({ saleId }: { saleId: string }) {
  const { db, allData, user, can, save, openOverlay } = useErp()
  const [error, setError] = useState('')
  const sale = db.sales.find((s) => s.id === saleId)
  if (!sale) return null
  const { finance } = sale
  const approves = can(need(ROLE.finance))
  const checksSupply = can(need(ROLE.purchases))
  const sells = can(need(ROLE.sales))
  const editsTerms = sells || approves
  const customer = saleCustomer(db, sale)

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    // Un campo bloqueado no se envía con el formulario: conserva su valor.
    const terms: Partial<Finance> = editsTerms
      ? {
          mode: values.mode,
          billing: values.billing,
          agreement: values.agreement,
          beneficiary: values.beneficiary.trim(),
          payer: values.payer.trim(),
          advance: round(Number(values.advance)),
          due: values.due,
          validUntil: values.validUntil,
        }
      : {}
    const next: Finance = {
      ...finance,
      ...terms,
      status: approves ? values.status : finance.status,
      note: values.note.trim(),
      supply: checksSupply ? !!values.supply : !!finance.supply,
      accepted: sells ? !!values.accepted : !!finance.accepted,
    }
    next.status = statusAfterChange(user, finance, next)
    const problem = needFinanceChange(saleId, next)(allData, user) || financeError(allData, sale, next)
    if (problem) {
      setError(problem)
      return
    }
    save(needFinanceChange(saleId, next), (draft) => {
      const target = draft.sales.find((s) => s.id === saleId)
      if (!target) return
      applyFinance(target, next, saleCustomer(draft, target))
      autoAdvance(draft, target)
    }, 'Condiciones guardadas.')
    openOverlay({ type: 'sale-detail', id: saleId })
  }

  return (
    <Panel title="Condiciones comerciales y financieras" subtitle={`${sale.id} · ${sale.client}`}>
      {customer ? (
        <form onSubmit={onSubmit}>
          <div className="formgrid">
            <SelectField
              label="Modalidad de pago"
              name="mode"
              options={paymentModes}
              defaultValue={finance.mode}
              disabled={!editsTerms}
            />
            <SelectField
              label="Estado de aprobación"
              name="status"
              options={financeStatuses}
              defaultValue={finance.status}
              disabled={!approves}
            />
            <SelectField
              label="Facturación"
              name="billing"
              options={billingOptions}
              defaultValue={finance.billing}
              disabled={!editsTerms}
            />
            <label className="field">
              <span>Convenio asociado</span>
              <select name="agreement" defaultValue={finance.agreement} disabled={!editsTerms}>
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
              disabled={!editsTerms}
            />
            <Field
              label="Responsable de pago (si aplica)"
              name="payer"
              defaultValue={finance.payer}
              disabled={!editsTerms}
            />
            <Field
              label="Anticipo mínimo autorizado USD"
              name="advance"
              type="number"
              min="0"
              step="0.01"
              defaultValue={finance.advance ?? 0}
              disabled={!editsTerms}
            />
            <Field
              label="Vencimiento del saldo"
              name="due"
              type="date"
              defaultValue={finance.due}
              disabled={!editsTerms}
            />
            <Field
              label="Vigencia de cotización"
              name="validUntil"
              type="date"
              defaultValue={finance.validUntil}
              disabled={!editsTerms}
            />
            <Field
              label="Condiciones y autorización / evidencia *"
              name="note"
              required
              defaultValue={finance.note}
            />
          </div>
          <label className="check-field gap">
            <input type="checkbox" name="supply" defaultChecked={finance.supply} disabled={!checksSupply} />
            Disponibilidad, costo, margen y tiempo de entrega verificados por Compras (demo)
          </label>
          <label className="check-field gap">
            <input type="checkbox" name="accepted" defaultChecked={finance.accepted} disabled={!sells} />
            Cliente aceptó valor y versión vigentes (registro demo)
          </label>
          <p className="smallnote">
            Comercial propone las condiciones y registra la aceptación, Compras verifica la disponibilidad y
            Financiero aprueba. Si Comercial cambia las condiciones, la aprobación vuelve a «Pendiente». Si apruebas un
            crédito sin vencimiento, se usará hoy más los días de plazo del cliente. Es una simulación.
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
