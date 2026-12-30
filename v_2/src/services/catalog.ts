import type { Database, Product, ProductValues } from '../types'
import { csvString, parseDelimited, parseNumber } from '../utils/csv'
import { daysSince, iso } from '../utils/dates'
import { money, normalize, bulkUid, uid } from '../utils/format'

export const margin = (p: Pick<Product, 'cost' | 'price' | 'shipping'>) =>
  p.price > 0 ? ((p.price - p.cost - p.shipping) / p.price) * 100 : 0

export const isStale = (p: Product, days: number) => daysSince(p.last) >= days

const pickValues = ({ cost, shipping, price, stock }: Product): ProductValues => ({ cost, shipping, price, stock })

/** Guarda un producto en el borrador de la base; registra historial y alertas si cambian sus costos. */
export function saveProduct(db: Database, product: Product, old?: Product) {
  if (!old) {
    db.products.push(product)
    return
  }
  const saved = { ...product, history: [...(old.history ?? [])] }
  const before = pickValues(old)
  const after = pickValues(product)
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    saved.history.push({ at: iso(), old: before, new: after })
    for (const key of ['cost', 'shipping'] as const) {
      if (old[key] === product[key]) continue
      db.alerts.unshift({
        id: bulkUid('AL'),
        sku: product.sku,
        name: product.name,
        supplier: product.supplier,
        kind: key === 'cost' ? 'Compra' : 'Envío',
        old: old[key],
        new: product[key],
        at: iso(),
        read: false,
      })
    }
  }
  db.products = db.products.map((p) => (p.id === old.id ? saved : p))
}

export interface ImportItem {
  product: Product
  old?: Product
  notes: string[]
}

/** Identifica una fila analizada y los valores con los que se comparó: cambia si otra persona edita el producto. */
export const importKey = ({ product, old }: ImportItem) =>
  JSON.stringify([
    normalize(product.sku),
    normalize(product.supplier),
    old ? [old.id, old.cost, old.shipping, old.price, old.stock] : null,
  ])

export interface ImportResult {
  items: ImportItem[]
  errors: string[]
}

export const NO_SUPPLIER = 'Seleccionar proveedor'

const columnAliases = {
  sku: ['sku', 'codigo', 'codigo producto', 'codigo de producto', 'referencia', 'codigo sku'],
  name: ['nombre', 'producto', 'descripcion', 'nombre producto', 'nombre del producto', 'item'],
  supplier: ['proveedor', 'supplier', 'distribuidor'],
  cost: ['costo', 'cost', 'costo compra', 'costo de compra', 'costo unitario', 'precio compra', 'costo proveedor'],
  price: ['precio', 'precio venta', 'precio de venta', 'pvp', 'price', 'precio unitario venta'],
  shipping: [
    'envio',
    'shipping',
    'costo envio',
    'costo de envio',
    'flete',
    'costo logistica',
    'costo de envio por unidad',
  ],
  stock: ['stock', 'disponibilidad', 'existencia', 'existencias', 'cantidad', 'inventario'],
  cat: ['categoria', 'category', 'familia'],
}
type Column = keyof typeof columnAliases

function reviewNotes(product: Product, old: Product | undefined, settings: Database['settings']): string[] {
  const notes: string[] = []
  if (!old) notes.push('Nuevo producto')
  else {
    const delta = product.cost - old.cost
    if (delta !== 0) notes.push(`Costo ${delta > 0 ? 'sube' : 'baja'} ${money(Math.abs(delta))}`)
    if (product.shipping !== old.shipping) notes.push('Envío modificado')
    if (product.price !== old.price) notes.push('Precio modificado')
    if (old.cost > 0 && Math.abs((delta / old.cost) * 100) >= settings.threshold) notes.push('Variación relevante')
  }

  const current = margin(product)
  const lowMargin = current < settings.margin
  if (lowMargin) notes.push('Margen bajo')

  const target = Math.min(95, Math.max(settings.margin, old ? margin(old) : settings.margin))
  const total = product.cost + product.shipping
  const costIncreased = !!old && total > old.cost + old.shipping
  if ((costIncreased && current < target) || lowMargin) {
    const suggestion = total / (1 - target / 100)
    notes.push('PVP sugerido ' + money(Math.ceil(suggestion * 100) / 100))
  }
  return notes.length ? notes : ['Sin cambios · revalidar']
}

/** Valida una lista de proveedor y la compara con el catálogo sin modificarlo. */
export function analyzeImport(text: string, fallbackSupplier: string, db: Database): ImportResult {
  const [header, ...rows] = parseDelimited(text)
  if (!header || !rows.length)
    return { items: [], errors: ['El CSV debe tener encabezados y al menos un producto.'] }

  const heads = header.map(normalize)
  const indexOf = (key: Column) => heads.findIndex((h) => columnAliases[key].includes(h))
  if (indexOf('sku') < 0 || indexOf('cost') < 0)
    return { items: [], errors: ['Faltan columnas obligatorias: SKU y costo.'] }

  const errors: string[] = []
  const items: ImportItem[] = []
  const used = new Set<string>()

  rows.forEach((row, index) => {
    const get = (key: Column) => row[indexOf(key)] ?? ''
    const fail = (message: string) => errors.push(`Fila ${index + 2}: ${message}`)
    const sku = get('sku').trim()
    const supplier = get('supplier').trim() || (fallbackSupplier === NO_SUPPLIER ? '' : fallbackSupplier)

    if (!sku || !supplier) return fail('SKU o proveedor faltante.')
    if (!db.suppliers.some((s) => normalize(s.name) === normalize(supplier)))
      return fail('proveedor no registrado. Créalo primero en Proveedores.')

    const key = normalize(sku) + '|' + normalize(supplier)
    if (used.has(key)) return fail('SKU y proveedor duplicados.')
    used.add(key)

    const old = db.products.find(
      (p) => normalize(p.sku) === normalize(sku) && normalize(p.supplier) === normalize(supplier),
    )
    const cost = parseNumber(get('cost'))
    const price = parseNumber(get('price'))
    const shipping = parseNumber(get('shipping'))
    const stock = parseNumber(get('stock'))
    const invalid = [cost, price, shipping, stock].some((n) => n !== null && (!Number.isFinite(n) || n < 0))
    if (cost === null || invalid) return fail('costo faltante o campo numérico inválido.')
    if (!old && (!get('name') || price === null)) return fail('producto nuevo requiere nombre y precio de venta.')

    const product: Product = {
      id: old?.id ?? bulkUid('PR'),
      sku: old?.sku ?? sku,
      name: get('name') || old?.name || sku,
      cat: get('cat') || old?.cat || 'Sin categoría',
      supplier: old?.supplier ?? supplier,
      cost,
      price: price ?? old?.price ?? 0,
      shipping: shipping ?? old?.shipping ?? 0,
      stock: stock ?? old?.stock ?? 0,
      last: iso(),
      history: old?.history ?? [],
    }
    items.push({ product, old, notes: reviewNotes(product, old, db.settings) })
  })
  return { items, errors }
}

/** Aplica las filas aprobadas, actualiza las solicitudes a proveedores y registra el lote. */
export function applyImport(db: Database, items: ImportItem[], source: string) {
  const updated = items.filter((i) => i.old).length
  const changes = items.filter(
    ({ old, product }) => old && (old.cost !== product.cost || old.shipping !== product.shipping),
  ).length
  items.forEach(({ product, old }) => saveProduct(db, product, old))

  for (const request of db.providerRequests) {
    const skus = items
      .filter((i) => normalize(i.product.supplier) === normalize(request.supplier))
      .map((i) => i.product.sku)
    if (!skus.length) continue
    const done = [...new Set([...(request.updatedSkus ?? []), ...skus])]
    request.updatedSkus = done
    request.status = request.skus.every((s) => done.includes(s)) ? 'Actualizado' : 'Actualización parcial'
  }
  db.batches.unshift({ id: uid('IMP'), date: iso(), source, updated, added: items.length - updated, changes })
}

export const templateCsv = () =>
  csvString([
    ['sku', 'nombre', 'proveedor', 'costo', 'precio', 'envio', 'stock', 'categoria'],
    ['TEC-001', 'Laptop 14', 'Tecno Distribución', 520, 649, 8, 12, 'Computación'],
  ])

export const catalogCsv = (products: Product[]) =>
  csvString([
    ['sku', 'nombre', 'categoria', 'proveedor', 'costo', 'precio', 'envio', 'stock', 'actualizado'],
    ...products.map((p) => [p.sku, p.name, p.cat, p.supplier, p.cost, p.price, p.shipping, p.stock, p.last]),
  ])

/** Lista para el proveedor: excluye el precio de venta y los márgenes. */
export const providerCsv = (products: Product[], supplier: string) =>
  csvString([
    ['sku', 'nombre', 'proveedor', 'costo', 'envio', 'stock'],
    ...products
      .filter((p) => p.supplier === supplier)
      .map((p) => [p.sku, p.name, p.supplier, p.cost, p.shipping, p.stock]),
  ])
