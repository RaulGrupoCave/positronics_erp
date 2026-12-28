import { useState } from 'react'
import { Button, Card, DataTable, Field, KeyValue, PageTitle, SelectField } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { channels, SALE_STAGE, salesReps } from '../data/constants'
import { addLog } from '../services/sales'
import type { Sale, SaleLine } from '../types'
import { iso } from '../utils/dates'
import { money, sum, uid } from '../utils/format'

interface CellInputProps {
  label: string
  value: number
  min: number
  step?: string
  onCommit: (value: number) => void
}

/** Número editable que se aplica al salir del campo o pulsar Enter; un valor inválido se revierte. */
function CellInput({ label, value, min, step, onCommit }: CellInputProps) {
  const [text, setText] = useState(String(value))
  const commit = () => {
    const next = Number(text)
    if (text.trim() === '' || !Number.isFinite(next) || next < min) setText(String(value))
    else {
      onCommit(next)
      setText(String(next))
    }
  }
  return (
    <input
      type="number"
      className="cell-input"
      aria-label={label}
      min={min}
      step={step}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit()
      }}
    />
  )
}

export function QuotePage() {
  const { db, save, quote, setQuote, notify, navigate, openOverlay } = useErp()
  const { clientId, client, owner, channel, lines } = quote
  const [productId, setProductId] = useState(db.products[0]?.id ?? '')
  const [qty, setQty] = useState('1')

  const findClient = (id: string) => (id ? db.sales.find((s) => s.clientId === id)?.client : undefined)
  const knownClient = findClient(clientId)

  const changeClientId = (value: string) => {
    const id = value.replace(/\D/g, '')
    const found = findClient(id)
    if (found) setQuote({ clientId: id, client: found })
    // El nombre que se completó solo pertenece a la cédula anterior: no debe quedar con otra.
    else if (knownClient && id !== clientId) setQuote({ clientId: id, client: '' })
    else setQuote({ clientId: id })
  }

  const amount = sum(lines, (l) => l.qty * l.price)
  const cost = sum(lines, (l) => l.qty * (l.cost + l.shipping))

  const updateLine = (index: number, patch: Partial<SaleLine>) =>
    setQuote({ lines: lines.map((l, i) => (i === index ? { ...l, ...patch } : l)) })

  const addLine = () => {
    const product = db.products.find((p) => p.id === productId)
    const units = Number(qty || 1)
    if (!product || !Number.isInteger(units) || units < 1) {
      notify('Selecciona un producto y cantidad válida.')
      return
    }
    const { sku, name, supplier, cost, shipping, price } = product
    setQuote({ lines: [...lines, { sku, name, supplier, cost, shipping, price, qty: units }] })
    setProductId(db.products[0].id)
    setQty('1')
  }

  const saveQuote = () => {
    if (!clientId || !client.trim() || !lines.length) {
      notify('Indica la cédula y el nombre del cliente, y agrega al menos un producto.')
      return
    }
    const sale: Sale = {
      id: uid('COT'),
      client,
      clientId,
      channel,
      owner,
      stage: SALE_STAGE.quote,
      amount,
      cost,
      lines,
      paid: 0,
      docs: [{ name: 'Cotización', type: 'Automático' }],
      created: iso(),
      log: [],
    }
    addLog(sale, 'Cotización creada desde catálogo maestro.')
    save((draft) => draft.sales.unshift(sale), 'Cotización guardada.')
    setQuote({ lines: [], clientId: '', client: '' })
    navigate('crm')
    openOverlay({ type: 'sale-detail', id: sale.id })
  }

  return (
    <>
      <PageTitle title="Cotizador" subtitle="Productos del catálogo maestro y costos vigentes">
        <Button icon="x" onClick={() => setQuote({ lines: [], clientId: '', client: '' })}>
          Nuevo cálculo
        </Button>
      </PageTitle>

      <div className="grid g2">
        <div className="card">
          <h2>Datos del cliente</h2>
          <div className="formgrid gap">
            <Field
              label="Número de cédula"
              inputMode="numeric"
              autoComplete="off"
              value={clientId}
              placeholder="Solo números"
              onChange={(e) => changeClientId(e.target.value)}
            />
            <Field
              label="Cliente"
              value={client}
              placeholder="Nombre del cliente"
              onChange={(e) => setQuote({ client: e.target.value })}
            />
            <SelectField
              label="Asesor"
              options={salesReps}
              value={owner}
              onChange={(e) => setQuote({ owner: e.target.value })}
            />
            <SelectField
              label="Canal de venta"
              options={channels}
              value={channel}
              onChange={(e) => setQuote({ channel: e.target.value })}
            />
          </div>
          <p className="smallnote" role="status">
            {!clientId
              ? 'Escribe la cédula para buscar al cliente.'
              : knownClient
                ? `Cliente encontrado: ${knownClient}.`
                : 'Cédula no registrada. Si es un cliente nuevo, escribe su nombre.'}
          </p>
        </div>
        <div className="card">
          <h2>Agregar producto</h2>
          <div className="formgrid gap">
            <label className="field wide">
              <span>Producto / proveedor</span>
              <select value={productId} onChange={(e) => setProductId(e.target.value)}>
                {db.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} | {p.supplier} | {money(p.price)}
                  </option>
                ))}
              </select>
            </label>
            <Field
              label="Cantidad"
              type="number"
              min="1"
              step="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
            <div className="actions align-end">
              <Button variant="primary" icon="plus" onClick={addLine}>
                Agregar
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Card title="Detalle de cotización" className="gap">
        <DataTable
          heads={['Producto', 'Cant.', 'Precio unitario', 'Costo + envío', 'Total', '']}
          rows={lines.map((l, i) => ({
            key: `${i}-${l.sku}-${l.supplier}`,
            cells: [
              <>
                {l.name}
                <div className="subcell">{l.supplier}</div>
              </>,
              <CellInput
                label={`Cantidad de ${l.name}`}
                value={l.qty}
                min={1}
                onCommit={(value) => updateLine(i, { qty: Math.round(value) })}
              />,
              <CellInput
                label={`Precio de ${l.name}`}
                value={l.price}
                min={0}
                step="0.01"
                onCommit={(price) => updateLine(i, { price })}
              />,
              money(l.cost + l.shipping),
              money(l.qty * l.price),
              <Button
                variant="small"
                onClick={() => setQuote({ lines: lines.filter((_, index) => index !== i) })}
              >
                Quitar
              </Button>,
            ],
          }))}
        />
        <div className="detail-grid gap">
          <KeyValue label="Subtotal estimado" value={money(amount)} />
          <KeyValue label="Costo total estimado" value={money(cost)} />
          <KeyValue label="Margen directo" value={money(amount - cost)} />
          <KeyValue label="Productos" value={sum(lines, (l) => l.qty)} />
        </div>
        <p className="smallnote">
          Los precios son referenciales antes de impuestos y cargos adicionales autorizados. El costo de envío
          unitario se conserva en el cálculo del margen.
        </p>
        <div className="actions gap">
          <Button variant="primary" icon="file" onClick={saveQuote}>
            Guardar cotización
          </Button>
        </div>
      </Card>
    </>
  )
}
