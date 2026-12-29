import type { SubmitEvent } from 'react'
import { Button, DataTable, KeyValue, Panel, PanelSection, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { ROLE } from '../data/users'
import { needSale } from '../services/permissions'
import { decideQuote, decisionError, quoteDecisions } from '../services/quotes'
import { autoAdvance } from '../services/stages'
import { dateLabel } from '../utils/dates'
import { money, num } from '../utils/format'
import { formValues } from '../utils/forms'

/** Última versión tal como la vería el cliente: sin costos, proveedores ni márgenes. */
export function QuotePreviewPanel({ id }: { id: string }) {
  const { db, can, save, notify, openOverlay, printDocument } = useErp()
  const sale = db.sales.find((s) => s.id === id)
  const version = sale?.versions.at(-1)
  if (!sale || !version) return null
  const { customer, lines, totals, decision } = version
  const blocked = decisionError(sale)
  const doc = sale.docs.find((d) => d.version === version.number)

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const evidence = values.evidence.trim()
    const problem = decisionError(sale) || (evidence ? '' : 'Registra la evidencia de la respuesta del cliente.')
    if (problem) {
      notify(problem)
      return
    }
    save(needSale(id, ROLE.sales), (draft) => {
      const target = draft.sales.find((s) => s.id === id)
      if (!target) return
      decideQuote(target, values.decision, evidence)
      autoAdvance(draft, target)
    }, 'Respuesta de prueba registrada.')
    openOverlay({ type: 'sale-detail', id })
  }

  return (
    <Panel
      title="Vista de cotización para cliente"
      subtitle={`${sale.id} · Versión ${version.number} · Vista local de demostración`}
    >
      <p className="callout neutral">
        Vista previa en este navegador. No se comparte ningún enlace ni se muestran costos internos.
      </p>
      <div className="detail-grid gap">
        <KeyValue label="Cliente" value={customer.name} />
        <KeyValue label="Asesor" value={sale.owner} />
        <KeyValue label="Vigencia" value={dateLabel(sale.finance.validUntil)} />
        <KeyValue label="Modalidad" value={sale.finance.mode} />
      </div>
      <div className="gap">
        <DataTable
          heads={['Producto', 'Cant.', 'Precio', 'Total']}
          rows={lines.map((l, i) => ({ key: i, cells: [l.name, l.qty, money(l.price), money(l.qty * l.price)] }))}
        />
      </div>
      <div className="detail-grid gap">
        <KeyValue label="Subtotal" value={money(totals.subtotal)} />
        <KeyValue label="Descuento" value={money(totals.discount)} />
        <KeyValue label="Envío" value={money(totals.shipping)} />
        <KeyValue label={`Impuesto (${num(totals.rate)} %)`} value={money(totals.tax)} />
        <KeyValue label="Total" value={money(totals.amount)} />
      </div>
      <div className="actions gap">
        {doc && (
          <Button variant="primary" icon="file" onClick={() => printDocument(sale, doc)}>
            PDF de cotización
          </Button>
        )}
        <Button onClick={() => openOverlay({ type: 'sale-detail', id })}>Volver al expediente</Button>
      </div>
      <PanelSection title="Respuesta del cliente">
        {decision && (
          <p className="callout neutral">
            Última respuesta: {decision.status} · {decision.evidence}
          </p>
        )}
        {blocked ? (
          <p className="callout gap">{blocked}</p>
        ) : !can(needSale(id, ROLE.sales)) ? (
          <p className="callout neutral gap">La respuesta del cliente la registra Comercial.</p>
        ) : (
          <form className="gap" onSubmit={onSubmit}>
            <div className="formgrid">
              <SelectField label="Respuesta registrada (demo)" name="decision" options={quoteDecisions} />
              <TextAreaField label="Identidad / evidencia de aceptación o comentario *" name="evidence" required />
            </div>
            <div className="actions gap">
              <Button variant="primary" type="submit">
                Registrar respuesta de prueba
              </Button>
            </div>
          </form>
        )}
      </PanelSection>
    </Panel>
  )
}
