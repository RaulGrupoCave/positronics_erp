import { useState, type SubmitEvent } from 'react'
import { CustomerCard } from '../components/shared/CustomerCard'
import { Button, Field, Panel, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { billingOptions, financeStatuses, paymentModes } from '../data/constants'
import { ROLE } from '../data/users'
import { need } from '../services/permissions'
import { isAgreementValid } from '../services/finance'
import { saleCustomer } from '../services/sales'
import { formValues } from '../utils/forms'

export function FinanceFormPanel({ saleId }: { saleId: string }) {
  const { db, can, openOverlay } = useErp()
  const { error, busy, submit } = useOperation()
  const sale = db.sales.find((s) => s.id === saleId)
  const [rev] = useState(sale?.rev)
  if (!sale) return null
  const { finance } = sale
  const approves = can(need(ROLE.finance))
  const checksSupply = can(need(ROLE.purchases))
  const sells = can(need(ROLE.sales))
  const editsTerms = sells || approves
  const customer = saleCustomer(db, sale)

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    // Los campos bloqueados no se envían: la operación conserva su valor.
    const values = formValues(e.currentTarget)
    if (await submit({ type: 'sale-finance', id: saleId, rev, values }, 'Condiciones guardadas.'))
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
            <Button variant="primary" type="submit" disabled={busy}>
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
