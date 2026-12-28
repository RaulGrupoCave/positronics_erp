import { useState, type SubmitEvent } from 'react'
import { Button, KeyValue, Panel, PanelSection, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { ADJUSTMENT_REQUESTED, adjustmentDecisions } from '../data/constants'
import { needAdjustmentDecision } from '../services/permissions'
import { authorName } from '../services/audit'
import { reviewAdjustment, reviewError } from '../services/adjustments'
import { netInvoice, netPaid } from '../services/sales'
import { dateTimeLabel } from '../utils/dates'
import { money } from '../utils/format'
import { formValues } from '../utils/forms'

export function AdjustmentDetailPanel({ saleId, id }: { saleId: string; id: string }) {
  const { db, allData, user, save, openOverlay } = useErp()
  const [error, setError] = useState('')
  const sale = db.sales.find((s) => s.id === saleId)
  const adjustment = sale?.adjustments.find((a) => a.id === id)
  if (!sale || !adjustment) return null
  const { type, amount, status, reason, at, evidence, reviewed, requestedBy, reviewedBy } = adjustment
  const denied = needAdjustmentDecision(saleId, id)(allData, user)

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const decision = { status: values.status, evidence: values.evidence }
    const problem = reviewError(sale, id, decision)
    if (problem) {
      setError(problem)
      return
    }
    save(needAdjustmentDecision(saleId, id), (draft) => {
      const target = draft.sales.find((s) => s.id === saleId)
      if (target && !reviewError(target, id, decision)) reviewAdjustment(target, id, decision)
    }, 'Decisión de prueba registrada.')
    openOverlay({ type: 'sale-detail', id: saleId })
  }

  return (
    <Panel title={type} subtitle={`${sale.id} · ${sale.client}`}>
      <div className="detail-grid">
        <KeyValue label="Importe" value={money(amount)} />
        <KeyValue label="Estado" value={status} />
        <KeyValue label="Factura neta (demo)" value={money(netInvoice(sale))} />
        <KeyValue label="Cobrado neto (demo)" value={money(netPaid(sale))} />
        <KeyValue label="Solicitado" value={dateTimeLabel(at)} />
        <KeyValue label="Solicitado por" value={authorName(db, requestedBy)} />
        {reviewed && <KeyValue label="Decidido" value={dateTimeLabel(reviewed)} />}
        {reviewed && <KeyValue label="Decidido por" value={authorName(db, reviewedBy)} />}
      </div>
      <PanelSection title="Motivo">
        <p>{reason}</p>
      </PanelSection>
      {evidence && (
        <PanelSection title="Evidencia de la decisión">
          <p>{evidence}</p>
        </PanelSection>
      )}
      {status === ADJUSTMENT_REQUESTED && denied && <p className="callout neutral gap">{denied}</p>}
      {status === ADJUSTMENT_REQUESTED && !denied && (
        <PanelSection title="Decisión">
          <p className="callout">Simulación: no modifica comprobantes reales ni mueve dinero.</p>
          <form className="gap" onSubmit={onSubmit}>
            <div className="formgrid">
              <SelectField label="Decisión" name="status" options={adjustmentDecisions} />
              <TextAreaField label="Evidencia y justificación *" name="evidence" required />
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="actions gap">
              <Button variant="primary" type="submit">
                Registrar decisión
              </Button>
            </div>
          </form>
        </PanelSection>
      )}
      <div className="actions gap">
        <Button onClick={() => openOverlay({ type: 'sale-detail', id: saleId })}>Volver al expediente</Button>
      </div>
    </Panel>
  )
}
