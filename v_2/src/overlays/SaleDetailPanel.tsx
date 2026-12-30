import type { SubmitEvent } from 'react'
import { OpenButton } from '../components/shared/Access'
import { CustomerCard } from '../components/shared/CustomerCard'
import { SaleFinanceSection } from '../components/shared/SaleFinanceSection'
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
import { useOperation } from '../context/useOperation'
import { activityTypes, SALE_STAGE, stageRoles, stages } from '../data/constants'
import { ROLE } from '../data/users'
import { quoteFromSale, quoteMailto, quoteMessage, reviseError } from '../services/quotes'
import type { Operation } from '../services/operations'
import { isActive, saleCustomer } from '../services/sales'
import { autoStages, stageFiles } from '../services/stages'
import { canSeeDoc, canSeePrices, need, needStage } from '../services/permissions'
import type { Sale, SaleDoc } from '../types'
import { dateTimeLabel } from '../utils/dates'
import { docHref, filesError, readAttachments, SALE_FILES } from '../utils/files'
import { money } from '../utils/format'
import { formFiles, formValues } from '../utils/forms'
import { whatsappLink } from '../utils/whatsapp'

/** Guarda un cambio y vuelve a abrir el expediente; si no se puede, avisa y conserva lo escrito. */
function useUpdateSale(id: string) {
  const { notify, openOverlay } = useErp()
  const { busy, submit } = useOperation(notify)
  const update = async (operation: Omit<Operation, 'id'>, message: string) => {
    if (await submit({ ...operation, id }, message)) openOverlay({ type: 'sale-detail', id })
  }
  return { busy, update }
}

function PlanForm({ sale }: { sale: Sale }) {
  const { busy, update } = useUpdateSale(sale.id)
  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    void update({ type: 'sale-plan', values: formValues(e.currentTarget) }, 'Planificación guardada.')
  }
  return (
    <form className="formgrid" onSubmit={onSubmit}>
      <Field label="Fecha objetivo" name="targetDate" type="date" defaultValue={sale.targetDate} />
      <div className="actions align-end">
        <Button type="submit" disabled={busy}>Guardar fecha</Button>
      </div>
    </form>
  )
}

function DocumentAction({ sale, doc }: { sale: Sale; doc: SaleDoc }) {
  const { printDocument } = useErp()
  const href = docHref(doc)
  if (href)
    return (
      <a className="btn small" href={href} download={doc.filename || doc.name}>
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
  const { db, can, setQuote, navigate, openOverlay, notify } = useErp()
  const canSell = can(need(ROLE.sales))
  const version = sale.versions.at(-1)
  // Teléfono actual de la ficha; si ya no existe, el que se guardó con la cotización.
  const phone = db.customers.find((c) => c.id === sale.customerId)?.phone || version?.customer.phone
  const canRevise = canSell && !sale.cancelled && sale.stage <= SALE_STAGE.purchaseCheck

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
            <OpenButton variant="small" overlay={{ type: 'quote-preview', id: sale.id }}>
              Vista cliente
            </OpenButton>
            {canSell && (
              <>
                <a className="btn small" href={quoteMailto(sale, version)}>
                  Correo · borrador
                </a>
                {phone && (
                  <a
                    className="btn small"
                    href={whatsappLink(phone, quoteMessage(sale, version))}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp · borrador
                  </a>
                )}
                <Button variant="small" onClick={copyMessage}>
                  Copiar mensaje
                </Button>
              </>
            )}
          </>
        )}
      </div>
    </PanelSection>
  )
}

function AdvanceForm({ sale }: { sale: Sale }) {
  const { insights, notify } = useErp()
  const { busy, update } = useUpdateSale(sale.id)
  const fileRule = stageFiles[sale.stage]
  // El cupo del cliente depende también de ventas de otros asesores.
  const block = insights.blocks[sale.id]

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    // La etapa que se está viendo: si otra persona ya la completó, no se avanza dos veces.
    const values = { ...formValues(form), stage: String(sale.stage) }
    const files = formFiles(form, 'files')
    const problem = filesError(files, SALE_FILES)
    if (problem) {
      notify(problem)
      return
    }

    try {
      await update({ type: 'sale-advance', values, files: await readAttachments(files) }, 'Etapa completada.')
    } catch {
      notify('No se pudieron leer los archivos adjuntos.')
    }
  }

  return (
    <form onSubmit={onSubmit}>
      {block && <p className="callout">Para avanzar: {block}</p>}
      <div className={block ? 'formgrid gap' : 'formgrid'}>
        <TextAreaField label="Confirmación / observaciones" name="note" />
        {fileRule && <FileField label={fileRule.label} name="files" accept=".pdf,.jpg,.jpeg,.png,.xml" />}
        {sale.stage === SALE_STAGE.purchaseInvoice && (
          <label className="check-field wide">
            <input type="checkbox" name="credit" /> Continuar con crédito autorizado (factura pendiente)
          </label>
        )}
      </div>
      <div className="actions gap">
        <Button variant="primary" type="submit" disabled={busy}>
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
  const { busy, update } = useUpdateSale(sale.id)
  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    if (values.note.trim()) void update({ type: 'sale-activity', values }, 'Actividad comercial registrada.')
  }
  return (
    <form className="formgrid" onSubmit={onSubmit}>
      <SelectField
        label="Tipo de actividad"
        name="activity"
        options={activityTypes}
      />
      <Field label="Próxima acción (opcional)" name="nextDate" type="date" />
      <TextAreaField label="Resultado / comentario" name="note" />
      <Button variant="wide" type="submit" disabled={busy}>
        Registrar actividad
      </Button>
    </form>
  )
}

export function SaleDetailPanel({ id }: { id: string }) {
  const { db, insights, user, can } = useErp()
  const sale = db.sales.find((s) => s.id === id)
  if (!sale) return null
  const customer = saleCustomer(db, sale)
  const active = isActive(sale)
  const autoStage = autoStages[sale.stage]
  const showPrices = canSeePrices(user)
  const docs = sale.docs.filter((doc) => canSeeDoc(user, doc))
  // El historial de cobros y ajustes menciona importes.
  const log = showPrices ? sale.log : sale.log.filter((entry) => !entry.msg.includes('$'))

  return (
    <Panel title={sale.client} subtitle={`${sale.id} · ${sale.channel} · ${sale.owner}`}>
      {insights.notices.filter((n) => n.saleId === id).map((alert) => (
        <p key={alert.kind} className="callout">
          <strong>{alert.kind}:</strong> {alert.message}
        </p>
      ))}
      <Stepper steps={stages} current={sale.stage} />
      <div className="detail-grid">
        <KeyValue
          label="Etapa actual"
          value={sale.cancelled ? `Cancelada en ${stages[sale.stage]}` : stages[sale.stage]}
        />
        <KeyValue label="Responsable actual" value={stageRoles[sale.stage]} />
        {showPrices && (
          <>
            <KeyValue label="Valor de venta" value={money(sale.amount)} />
            <KeyValue label="Cobrado" value={money(sale.paid)} />
          </>
        )}
      </div>
      <PanelSection title="Ficha del cliente">
        <CustomerCard customer={customer} />
        <div className="actions gap">
          {customer ? (
            <OpenButton variant="small" overlay={{ type: 'customer-detail', id: customer.id }}>
              Ver ficha
            </OpenButton>
          ) : (
            <OpenButton variant="small" overlay={{ type: 'customer-link', saleId: id }}>
              Vincular o registrar cliente
            </OpenButton>
          )}
        </div>
      </PanelSection>
      {showPrices && (
        <>
          <QuoteSection sale={sale} />
          <SaleFinanceSection sale={sale} />
        </>
      )}
      {active && can(need(ROLE.sales)) && (
        <PanelSection title="Planificación">
          <PlanForm sale={sale} />
        </PanelSection>
      )}
      {sale.lines.length > 0 && (
        <PanelSection title="Productos de la operación">
          <DataTable
            heads={['Producto', 'Proveedor', 'Cant.', ...(showPrices ? ['Total'] : [])]}
            rows={sale.lines.map((l, i) => ({
              key: i,
              cells: [l.name, l.supplier, l.qty, ...(showPrices ? [money(l.qty * l.price)] : [])],
            }))}
          />
        </PanelSection>
      )}
      <PanelSection title="Expediente documental">
        {docs.map((doc, i) => (
          <RowLine key={i} label={doc.name}>
            <DocumentAction sale={sale} doc={doc} />
          </RowLine>
        ))}
        {!docs.length && <p className="secondary">Aún no hay documentos.</p>}
      </PanelSection>
      {active ? (
        <PanelSection title="Acción de la etapa">
          {can(needStage(id)) ? (
            <AdvanceForm sale={sale} />
          ) : (
            <p className="callout neutral">Esta etapa la completa {stageRoles[sale.stage]}.</p>
          )}
          {autoStage && <p className="smallnote">Esta etapa se completa sola cuando {autoStage.when}.</p>}
        </PanelSection>
      ) : (
        <PanelSection>
          <p className="callout neutral">
            Operación {sale.cancelled ? 'cancelada' : 'cerrada'}. El expediente se conserva.
          </p>
        </PanelSection>
      )}
      <PanelSection title="Comunicaciones">
        <ActivityForm sale={sale} />
        <Timeline log={log} />
      </PanelSection>
    </Panel>
  )
}
