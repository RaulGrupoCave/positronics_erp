import { useState, type SubmitEvent } from 'react'
import { CustomerCard } from '../components/shared/CustomerCard'
import { Button, Field, FileField, KeyValue, Panel, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { ROLE } from '../data/users'
import { needSale } from '../services/permissions'
import { invoiceBlock, invoiceError, registerInvoice } from '../services/payments'
import { hasInvoice, INVOICE_ATTACHED, INVOICE_REQUESTED, saleCustomer } from '../services/sales'
import { autoAdvance } from '../services/stages'
import { dateTimeLabel } from '../utils/dates'
import { readAttachments, tooLarge } from '../utils/files'
import { money } from '../utils/format'
import { formFiles, formValues } from '../utils/forms'

export function InvoiceFormPanel({ saleId }: { saleId: string }) {
  const { db, save, notify, openOverlay } = useErp()
  const sale = db.sales.find((s) => s.id === saleId)
  const [status, setStatus] = useState(sale?.invoice ? INVOICE_ATTACHED : INVOICE_REQUESTED)
  const [error, setError] = useState('')
  if (!sale) return null
  const { invoice } = sale
  const attaching = status === INVOICE_ATTACHED
  const registered = hasInvoice(sale)
  const block = registered ? '' : invoiceBlock(db, sale)

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const values = { status, reference: formValues(form).reference }
    const files = formFiles(form, 'file')
    const problem =
      invoiceError(db, sale, values, files[0]?.name) ||
      (tooLarge(files) ? 'En la demo, cada adjunto debe pesar menos de 750 KB.' : '')
    if (problem) {
      setError(problem)
      return
    }

    try {
      const [file] = await readAttachments(files)
      // La lectura del archivo es asíncrona: se valida otra vez con los datos más recientes.
      let conflict = ''
      save(needSale(saleId, ROLE.finance), (draft) => {
        const target = draft.sales.find((s) => s.id === saleId)
        conflict = target ? invoiceError(draft, target, values, file?.name) : 'La operación ya no existe.'
        if (!target || conflict) return
        registerInvoice(draft, target, values, file)
        autoAdvance(draft, target)
      }, 'Registro de facturación guardado.')
      if (conflict) notify(conflict)
      openOverlay({ type: 'sale-detail', id: saleId })
    } catch {
      setError('No se pudo leer el archivo adjunto.')
    }
  }

  return (
    <Panel title="Facturación electrónica" subtitle={`${sale.id} · ${sale.client}`}>
      <CustomerCard customer={registered ? (invoice?.customer ?? undefined) : saleCustomer(db, sale)} />
      <p className="callout neutral gap">
        Ecuafact / SRI: conexión pendiente. No se emite ni autoriza una factura tributaria; solo se registra una
        solicitud o un comprobante de prueba.
      </p>
      {invoice && (
        <div className="detail-grid gap">
          <KeyValue label="Estado" value={invoice.status} />
          <KeyValue label="Importe original" value={money(invoice.amount)} />
          <KeyValue label="Referencia" value={invoice.reference} />
          <KeyValue label="Registrada" value={dateTimeLabel(invoice.at)} />
        </div>
      )}
      {block && <p className="callout gap">{block}</p>}
      {!registered && !block && (
        <form className="gap" onSubmit={onSubmit}>
          <div className="formgrid">
            <SelectField
              label="Acción"
              name="status"
              options={invoice ? [INVOICE_ATTACHED] : [INVOICE_REQUESTED, INVOICE_ATTACHED]}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            />
            <Field
              label={attaching ? 'Referencia de prueba *' : 'Referencia de prueba (opcional)'}
              name="reference"
              required={attaching}
            />
            {attaching && (
              <FileField label="Comprobante de prueba en XML o PDF *" name="file" accept=".xml,.pdf" multiple={false} />
            )}
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="actions gap">
            <Button variant="primary" type="submit">
              {attaching ? 'Registrar comprobante' : 'Registrar solicitud'}
            </Button>
          </div>
        </form>
      )}
      <div className="actions gap">
        <Button onClick={() => openOverlay({ type: 'sale-detail', id: saleId })}>Volver al expediente</Button>
      </div>
    </Panel>
  )
}
