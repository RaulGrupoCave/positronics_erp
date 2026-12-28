import type { SubmitEvent } from 'react'
import { CustomerCard } from '../components/shared/CustomerCard'
import {
  Button,
  DataTable,
  Field,
  FileField,
  Flag,
  KeyValue,
  Panel,
  PanelSection,
  RowLine,
  SelectField,
  Stepper,
  TextAreaField,
  Timeline,
} from '../components/ui'
import { useErp } from '../context/ErpContext'
import { SALE_STAGE, stageRoles, stages } from '../data/constants'
import { creditAdvanceError } from '../services/finance'
import { quoteFromSale, quoteMailto, quoteMessage, reviseError } from '../services/quotes'
import { addDoc, addLog, isClosed, saleBalance, saleCustomer } from '../services/sales'
import type { Sale, SaleDoc } from '../types'
import { dateLabel, dateTimeLabel, fullDateLabel, iso, stamp } from '../utils/dates'
import { readAttachments, tooLarge } from '../utils/files'
import { money, unique } from '../utils/format'
import { formFiles, formValues } from '../utils/forms'

/** Etapas que exigen un adjunto para poder completarse. */
const requiredFiles: Record<number, { label: string; docPrefix: string; missing: string }> = {
  [SALE_STAGE.purchaseInvoice]: {
    label: 'Factura(s) de compra',
    docPrefix: 'Factura compra',
    missing: 'Adjunta factura de compra o registra autorización de crédito.',
  },
  [SALE_STAGE.saleInvoice]: {
    label: 'Factura de venta',
    docPrefix: 'Factura venta',
    missing: 'Adjunta la factura de venta.',
  },
  [SALE_STAGE.dispatch]: {
    label: 'Guía de envío',
    docPrefix: 'Guía',
    missing: 'Adjunta la guía de envío.',
  },
}

/** Documentos que el flujo genera al entrar en una etapa. */
function addStageDocuments(sale: Sale) {
  switch (sale.stage) {
    case SALE_STAGE.quote:
      addDoc(sale, 'Cotización')
      break
    case SALE_STAGE.order:
      addDoc(sale, 'Orden de compra')
      break
    case SALE_STAGE.supplierOrders: {
      const suppliers = unique(sale.lines.map((l) => l.supplier))
      const names = suppliers.length ? suppliers : ['Proveedor por asignar']
      names.forEach((name) => addDoc(sale, `Orden de pedido · ${name}`))
      break
    }
    case SALE_STAGE.dispatch:
      addDoc(sale, 'Orden de despacho')
      addDoc(sale, 'Nota de entrega sin precios')
      break
    case SALE_STAGE.closed:
      sale.closedAt = stamp()
      addDoc(sale, 'Liquidación final')
      break
  }
}

function useUpdateSale(id: string) {
  const { save, openOverlay } = useErp()
  return (mutate: (sale: Sale) => void, message: string) => {
    save((draft) => {
      const sale = draft.sales.find((s) => s.id === id)
      if (sale) mutate(sale)
    }, message)
    openOverlay({ type: 'sale-detail', id })
  }
}

function PlanForm({ sale }: { sale: Sale }) {
  const update = useUpdateSale(sale.id)
  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { targetDate } = formValues(e.currentTarget)
    update((s) => {
      s.targetDate = targetDate
      addLog(s, targetDate ? `Fecha objetivo: ${dateLabel(targetDate)}` : 'Fecha objetivo eliminada.')
    }, 'Planificación guardada.')
  }
  return (
    <form className="formgrid" onSubmit={onSubmit}>
      <Field label="Fecha objetivo" name="targetDate" type="date" defaultValue={sale.targetDate} />
      <div className="actions align-end">
        <Button type="submit">Guardar fecha</Button>
      </div>
    </form>
  )
}

function DocumentAction({ sale, doc }: { sale: Sale; doc: SaleDoc }) {
  const { printDocument } = useErp()
  if (doc.data)
    return (
      <a className="btn small" href={doc.data} download={doc.filename || doc.name}>
        Descargar
      </a>
    )
  if (doc.type === 'Automático')
    return (
      <Button variant="small" icon="file" onClick={() => printDocument(sale, doc)}>
        Ver documento
      </Button>
    )
  return <Flag>{doc.type || 'Registro'}</Flag>
}

function QuoteSection({ sale }: { sale: Sale }) {
  const { db, setQuote, navigate, openOverlay, notify } = useErp()
  const version = sale.versions.at(-1)
  const canRevise = sale.stage <= SALE_STAGE.purchaseCheck

  const revise = () => {
    const customer = saleCustomer(db, sale)
    if (!customer) {
      openOverlay({ type: 'customer-link', saleId: sale.id })
      return
    }
    const problem = reviseError(sale)
    if (problem) {
      notify(problem)
      return
    }
    setQuote(quoteFromSale(sale, customer))
    navigate('quote')
  }

  const copyMessage = async () => {
    if (!version) return
    try {
      await navigator.clipboard.writeText(quoteMessage(sale, version))
      notify('Mensaje copiado. Pégalo donde quieras enviarlo.')
    } catch {
      notify('No se pudo copiar el mensaje.')
    }
  }

  if (!version && !canRevise) return null
  return (
    <PanelSection title="Cotización">
      {version ? (
        <DataTable
          heads={['Versión', 'Guardada', 'Total', 'Respuesta del cliente']}
          rows={sale.versions.toReversed().map((v) => ({
            key: v.number,
            cells: [
              `v${v.number}`,
              dateTimeLabel(v.at),
              money(v.totals.amount),
              v.decision ? `${v.decision.status} · ${v.decision.evidence}` : 'Sin respuesta',
            ],
          }))}
        />
      ) : (
        <p className="secondary">Aún no hay una cotización guardada con versiones.</p>
      )}
      <div className="actions gap">
        {canRevise && (
          <Button variant="small" icon="calculator" onClick={revise}>
            Crear / revisar cotización
          </Button>
        )}
        {version && (
          <>
            <Button variant="small" onClick={() => openOverlay({ type: 'quote-preview', id: sale.id })}>
              Vista cliente
            </Button>
            <a className="btn small" href={quoteMailto(sale, version)}>
              Correo · borrador
            </a>
            <Button variant="small" onClick={copyMessage}>
              Copiar mensaje
            </Button>
          </>
        )}
      </div>
    </PanelSection>
  )
}

function FinanceSection({ sale }: { sale: Sale }) {
  const { openOverlay } = useErp()
  const { mode, status, billing, due, supply, accepted } = sale.finance
  return (
    <PanelSection title="Condiciones comerciales y financieras">
      <div className="detail-grid">
        <KeyValue label="Modalidad" value={mode} />
        <KeyValue label="Aprobación" value={status} />
        <KeyValue label="Saldo" value={money(saleBalance(sale))} />
        <KeyValue label="Vencimiento" value={fullDateLabel(due)} />
        <KeyValue label="Emisión" value={billing} />
        <KeyValue label="Disponibilidad" value={supply ? 'Verificada (demo)' : 'Pendiente'} />
        <KeyValue label="Aceptación del cliente" value={accepted ? 'Registrada (demo)' : 'Pendiente'} />
      </div>
      <div className="actions gap">
        <Button variant="small" onClick={() => openOverlay({ type: 'finance-form', saleId: sale.id })}>
          Condiciones / aprobación
        </Button>
      </div>
    </PanelSection>
  )
}

function AdvanceForm({ sale }: { sale: Sale }) {
  const { db, notify } = useErp()
  const update = useUpdateSale(sale.id)
  const fileRule = requiredFiles[sale.stage]
  const allowsCredit = sale.stage === SALE_STAGE.purchaseInvoice
  const isSettlement = sale.stage === SALE_STAGE.settlement

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const values = formValues(form)
    const files = formFiles(form, 'files')
    const hasCredit = allowsCredit && !!values.credit

    if (!values.note.trim()) {
      notify('Registra una confirmación u observación de la etapa.')
      return
    }
    if (fileRule && !files.length && !hasCredit) {
      notify(fileRule.missing)
      return
    }
    const creditProblem = creditAdvanceError(db, sale)
    if (creditProblem) {
      notify(creditProblem)
      return
    }
    if (tooLarge(files)) {
      notify('En la demo, cada adjunto debe pesar menos de 750 KB.')
      return
    }
    if (isSettlement && Number(values.paid) < sale.amount) {
      notify('Para cerrar la operación debes conciliar el cobro total.')
      return
    }

    try {
      const attachments = await readAttachments(files)
      update((s) => {
        // La lectura de archivos es asíncrona: evita avanzar dos veces la misma etapa.
        if (s.stage !== sale.stage) return
        if (isSettlement) s.paid = Number(values.paid)
        attachments.forEach(({ name, data }) =>
          addDoc(s, `${fileRule.docPrefix} · ${name}`, 'Adjunto', { data, filename: name }),
        )
        if (hasCredit) addDoc(s, 'Autorización de crédito', 'Registro')
        s.stage++
        addStageDocuments(s)
        addLog(s, `Etapa ${stages[s.stage]} · ${values.note}`)
      }, 'Etapa completada.')
    } catch {
      notify('No se pudieron leer los archivos adjuntos.')
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="formgrid">
        <TextAreaField label="Confirmación / observaciones" name="note" />
        {fileRule && <FileField label={fileRule.label} name="files" accept=".pdf,.jpg,.jpeg,.png,.xml" />}
        {allowsCredit && (
          <label className="check-field wide">
            <input type="checkbox" name="credit" /> Continuar con crédito autorizado (factura pendiente)
          </label>
        )}
        {isSettlement && (
          <Field
            label="Cobro total acumulado"
            name="paid"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={sale.paid}
          />
        )}
      </div>
      <div className="actions gap">
        <Button variant="primary" type="submit">
          Completar y pasar a {stages[sale.stage + 1]}
        </Button>
      </div>
      <p className="smallnote">
        Es una simulación de transición; confirma los requisitos de tu etapa antes de continuar.
      </p>
    </form>
  )
}

function ActivityForm({ sale }: { sale: Sale }) {
  const update = useUpdateSale(sale.id)
  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { activity, nextDate, note } = formValues(e.currentTarget)
    const text = note.trim()
    if (!text) return
    update((s) => {
      s.activities = [...(s.activities ?? []), { type: activity, at: iso(), next: nextDate, note: text }]
      addLog(s, `${activity} · ${text}${nextDate ? ` · Próxima acción ${dateLabel(nextDate)}` : ''}`)
    }, 'Actividad comercial registrada.')
  }
  return (
    <form className="formgrid" onSubmit={onSubmit}>
      <SelectField
        label="Tipo de actividad"
        name="activity"
        options={['Comentario', 'Llamada', 'Visita', 'Reunión', 'Seguimiento', 'Posventa']}
      />
      <Field label="Próxima acción (opcional)" name="nextDate" type="date" />
      <TextAreaField label="Resultado / comentario" name="note" />
      <Button variant="wide" type="submit">
        Registrar actividad
      </Button>
    </form>
  )
}

export function SaleDetailPanel({ id }: { id: string }) {
  const { db, openOverlay } = useErp()
  const sale = db.sales.find((s) => s.id === id)
  if (!sale) return null
  const customer = saleCustomer(db, sale)
  const closed = isClosed(sale)

  return (
    <Panel title={sale.client} subtitle={`${sale.id} · ${sale.channel} · ${sale.owner}`}>
      <Stepper steps={stages} current={sale.stage} />
      <div className="detail-grid">
        <KeyValue label="Etapa actual" value={stages[sale.stage]} />
        <KeyValue label="Responsable actual" value={stageRoles[sale.stage]} />
        <KeyValue label="Valor de venta" value={money(sale.amount)} />
        <KeyValue label="Cobrado" value={money(sale.paid)} />
      </div>
      <PanelSection title="Ficha del cliente">
        <CustomerCard customer={customer} />
        <div className="actions gap">
          {customer ? (
            <Button variant="small" onClick={() => openOverlay({ type: 'customer-detail', id: customer.id })}>
              Ver ficha
            </Button>
          ) : (
            <Button variant="small" onClick={() => openOverlay({ type: 'customer-link', saleId: id })}>
              Vincular o registrar cliente
            </Button>
          )}
        </div>
      </PanelSection>
      <QuoteSection sale={sale} />
      <FinanceSection sale={sale} />
      {!closed && (
        <PanelSection title="Planificación">
          <PlanForm sale={sale} />
        </PanelSection>
      )}
      {sale.lines.length > 0 && (
        <PanelSection title="Productos de la operación">
          <DataTable
            heads={['Producto', 'Proveedor', 'Cant.', 'Total']}
            rows={sale.lines.map((l, i) => ({
              key: i,
              cells: [l.name, l.supplier, l.qty, money(l.qty * l.price)],
            }))}
          />
        </PanelSection>
      )}
      <PanelSection title="Expediente documental">
        {sale.docs.map((doc, i) => (
          <RowLine key={i} label={doc.name}>
            <DocumentAction sale={sale} doc={doc} />
          </RowLine>
        ))}
        {!sale.docs.length && <p className="secondary">Aún no hay documentos.</p>}
      </PanelSection>
      {closed ? (
        <PanelSection>
          <p className="callout neutral">Operación cerrada. El expediente se conserva.</p>
        </PanelSection>
      ) : (
        <PanelSection title="Acción de la etapa">
          <AdvanceForm sale={sale} />
        </PanelSection>
      )}
      <PanelSection title="Comunicaciones">
        <ActivityForm sale={sale} />
        <Timeline log={sale.log} />
      </PanelSection>
    </Panel>
  )
}
