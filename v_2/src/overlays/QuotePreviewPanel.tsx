import type { SubmitEvent } from 'react'
import { Button, DataTable, KeyValue, Panel, PanelSection, SelectField, TextAreaField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import { ROLE } from '../data/users'
import { needSale } from '../services/permissions'
import { decisionError, quoteDecisions } from '../services/quotes'
import { dateLabel } from '../utils/dates'
import { money, num } from '../utils/format'
import { formValues } from '../utils/forms'

/** Última versión tal como la vería el cliente: sin costos, proveedores ni márgenes. */
export function QuotePreviewPanel({ id }: { id: string }) {
  const { db, can, openOverlay, printDocument } = useErp()
  const { error, busy, submit } = useOperation()
  const sale = db.sales.find((s) => s.id === id)
  const version = sale?.versions.at(-1)
  if (!sale || !version) return null
  const { customer, lines, totals, decision } = version
  const blocked = decisionError(sale)
  const doc = sale.docs.find((d) => d.version === version.number)

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    // La respuesta corresponde a la versión que se está viendo.
    const values = { ...formValues(e.currentTarget), version: String(version.number) }
    if (await submit({ type: 'sale-decision', id, values }, 'Respuesta de prueba registrada.'))
      openOverlay({ type: 'sale-detail', id })
  }

  return (
    <Panel
      title="Vista de cotización para cliente"
      subtitle={`${sale.id} · Versión ${version.number} · Vista local de demostración`}
    >
      <p className="callout neutral">
        Vista previa interna. No se comparte ningún enlace ni se muestran costos internos.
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
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="actions gap">
              <Button variant="primary" type="submit" disabled={busy}>
                Registrar respuesta de prueba
              </Button>
            </div>
          </form>
        )}
      </PanelSection>
    </Panel>
  )
}
