import { useState, type ChangeEvent, type SubmitEvent } from 'react'
import { Button, DataTable, Flag, Panel, PanelSection, SelectField, type FlagColor } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useOperation } from '../context/useOperation'
import {
  analyzeImport,
  importKey,
  margin,
  NO_SUPPLIER,
  templateCsv,
  type ImportItem,
  type ImportResult,
} from '../services/catalog'
import { excelToCsv } from '../utils/excel'
import { download } from '../utils/files'
import { money, num } from '../utils/format'
import { formValues } from '../utils/forms'

const PLACEHOLDER = `sku,nombre,proveedor,costo,precio,envio,stock
TEC-001,Laptop 14, Tecno Distribución,520,649,8,10`

function noteColor(note: string): FlagColor | undefined {
  if (note.includes('relevante') || note.includes('bajo')) return 'red'
  return note.includes('modificado') ? 'yellow' : undefined
}

interface ImportPreviewProps {
  result: ImportResult
  busy: boolean
  onApply: (items: ImportItem[]) => void
}

function ImportPreview({ result, busy, onApply }: ImportPreviewProps) {
  const { db } = useErp()
  const { items, errors } = result
  const [selected, setSelected] = useState(() => new Set(items))
  const toggle = (item: ImportItem) => {
    const next = new Set(selected)
    if (!next.delete(item)) next.add(item)
    setSelected(next)
  }

  return (
    <PanelSection title="Resultado de validación">
      {errors.length > 0 && (
        <div className="callout">
          {errors.map((error) => (
            <div key={error}>{error}</div>
          ))}
          Las filas válidas están separadas de los errores.
        </div>
      )}
      {items.length ? (
        <>
          <DataTable
            heads={['SKU / producto', 'Proveedor', 'Anterior', 'Nuevo costo', 'Envío', 'Margen', 'Revisión']}
            rows={items.map((item) => {
              const { product, old, notes } = item
              return {
                key: product.id,
                cells: [
                  <label className="check-cell">
                    <input type="checkbox" checked={selected.has(item)} onChange={() => toggle(item)} />
                    <span>
                      {product.sku}
                      <div className="subcell">{product.name}</div>
                    </span>
                  </label>,
                  product.supplier,
                  old ? money(old.cost) : 'Nuevo',
                  money(product.cost),
                  money(product.shipping),
                  <Flag color={margin(product) < db.settings.margin ? 'red' : 'green'}>
                    {num(margin(product))}%
                  </Flag>,
                  <div className="flag-list">
                    {notes.map((note) => (
                      <Flag key={note} color={noteColor(note)}>
                        {note}
                      </Flag>
                    ))}
                  </div>,
                ],
              }
            })}
          />
          <div className="actions gap">
            <Button
              variant="primary"
              icon="check"
              disabled={busy}
              onClick={() => onApply(items.filter((item) => selected.has(item)))}
            >
              Aplicar filas seleccionadas
            </Button>
          </div>
          <p className="smallnote">Ningún costo ni precio cambia hasta que Compras apruebe las filas.</p>
        </>
      ) : (
        <p className="empty">No hay filas válidas para aplicar.</p>
      )}
    </PanelSection>
  )
}

export function ImportModal() {
  const { db, notify, navigate } = useErp()
  const { busy, submit } = useOperation(notify)
  const [text, setText] = useState('')
  const [source, setSource] = useState('Lista pegada')
  const [analysis, setAnalysis] = useState<{ run: number; text: string; supplier: string; result: ImportResult } | null>(null)

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    // Al fallar se quita el archivo elegido, para no confundirlo con los datos que siguen en pantalla.
    const reject = (message: string) => {
      input.value = ''
      notify(message)
    }
    const name = file.name.toLowerCase()
    if (name.endsWith('.xls')) {
      reject('El formato .xls no es compatible. Guárdalo en Excel como .xlsx.')
      return
    }
    try {
      const content = name.endsWith('.xlsx') ? await excelToCsv(file) : await file.text()
      if (!content.trim()) {
        reject('El archivo está vacío.')
        return
      }
      setText(content)
      setSource(file.name)
    } catch {
      reject('No se pudo leer el archivo.')
    }
  }

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!text.trim()) {
      notify('Carga un archivo CSV o Excel, o pega los datos.')
      return
    }
    const { supplier } = formValues(e.currentTarget)
    setAnalysis({ run: (analysis?.run ?? 0) + 1, text, supplier, result: analyzeImport(text, supplier, db) })
  }

  const onApply = async (items: ImportItem[]) => {
    if (!analysis || !items.length) {
      notify('Selecciona al menos una fila válida.')
      return
    }
    const updated = items.filter((i) => i.old).length
    // Se envía la lista analizada, no lo que se haya escrito después: las filas se calculan de nuevo al guardar.
    const saved = await submit(
      {
        type: 'product-import',
        id: 'catalogo',
        values: { supplier: analysis.supplier, source },
        text: analysis.text,
        picked: items.map(importKey),
      },
      `Actualización aplicada: ${updated} actualizados, ${items.length - updated} nuevos.`,
    )
    if (saved) navigate('catalogUpdates')
  }

  return (
    <Panel
      kind="modal"
      title="Importación semanal de catálogo"
      subtitle="Sube un archivo CSV o Excel, o pega una lista de precios del proveedor. Antes de guardar se comparan los costos y precios."
    >
      <form onSubmit={onSubmit}>
        <div className="formgrid">
          <SelectField
            label="Proveedor de origen (si falta en el archivo)"
            name="supplier"
            options={[NO_SUPPLIER, ...db.suppliers.map((s) => s.name)]}
          />
          <label className="field">
            <span>Archivo Excel (.xlsx), CSV o TXT</span>
            <input type="file" accept=".xlsx,.csv,.txt,.tsv,text/csv,text/plain" onChange={onFile} />
          </label>
          <label className="field wide">
            <span>Datos del catálogo</span>
            <textarea
              rows={7}
              placeholder={PLACEHOLDER}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
        </div>
        <div className="actions gap">
          <Button variant="primary" type="submit" icon="spark">
            Analizar cambios
          </Button>
          <Button
            icon="download"
            onClick={() => download('plantilla-catalogo-proveedor.csv', templateCsv())}
          >
            Plantilla CSV
          </Button>
        </div>
        <div className="smallnote">
          Columnas admitidas: SKU, nombre, proveedor, costo, precio, envío, stock y categoría; se reconocen
          encabezados comunes. En Excel se lee solo la primera hoja, con los encabezados en la primera fila.
        </div>
      </form>
      {analysis && <ImportPreview key={analysis.run} result={analysis.result} busy={busy} onApply={onApply} />}
    </Panel>
  )
}
