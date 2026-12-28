import type { PriceItem, PriceList } from '../types'
import { parseNumber } from '../utils/csv'
import { stamp } from '../utils/dates'
import { normalize, round } from '../utils/format'

/** Dirección de solo lectura: entrega el código, el producto y el precio contado de la hoja. Se define en `.env`. */
const PRICE_LIST_URL: string | undefined = import.meta.env.VITE_PRICE_LIST_URL
export const hasPriceListUrl = !!PRICE_LIST_URL
const TIMEOUT_MS = 30000
const HEADERS = ['codigo', 'producto', 'precio contado']

/** Proveedor de los productos de la hoja, que no lo indica. */
export const UNASSIGNED_SUPPLIER = 'Por asignar'

const cell = (row: unknown[], index: number) => String(row[index] ?? '').trim()

/** Convierte las filas de la hoja en productos. Falla si las columnas no son las esperadas. */
export function parsePriceList(data: unknown): PriceList {
  const rows = Array.isArray(data) ? data.filter((row): row is unknown[] => Array.isArray(row)) : []
  const header = rows.findIndex((row) => HEADERS.every((name, i) => normalize(cell(row, i)) === name))
  if (header < 0) throw new Error('La hoja no tiene las columnas Código, Producto y Precio Contado.')

  const items = new Map<string, PriceItem>()
  let skipped = 0
  for (const row of rows.slice(header + 1)) {
    const [code, name, priceText] = [cell(row, 0), cell(row, 1), cell(row, 2)]
    if (!code || !name) {
      // Los títulos y las filas vacías no llevan precio; una fila con precio está incompleta.
      if (priceText) skipped++
      continue
    }
    if (items.has(code)) {
      skipped++
      continue
    }
    const price = round(parseNumber(priceText) ?? 0)
    items.set(code, { code, name, price: price > 0 ? price : null })
  }
  if (!items.size) throw new Error('La hoja no tiene productos.')
  return { items: [...items.values()], skipped, at: stamp() }
}

export async function fetchPriceList(signal: AbortSignal): Promise<PriceList> {
  if (!PRICE_LIST_URL) throw new Error('Falta VITE_PRICE_LIST_URL en el archivo .env.')
  const response = await fetch(PRICE_LIST_URL, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  })
  if (!response.ok) throw new Error('La hoja no respondió.')
  return parsePriceList(await response.json())
}

/** Busca por nombre o código; las palabras pueden ir en cualquier orden. */
export function searchPriceList(items: PriceItem[], search: string): PriceItem[] {
  const words = normalize(search).split(/\s+/).filter(Boolean)
  return items.filter((item) => {
    const text = normalize(`${item.code} ${item.name}`)
    return words.every((word) => text.includes(word))
  })
}
