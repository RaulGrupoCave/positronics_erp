import { csvString } from './csv'

type Cell = string | number | boolean | Date | null

function cellText(cell: Cell): string {
  if (cell === null) return ''
  if (cell instanceof Date) return cell.toISOString().slice(0, 10)
  // Excel trabaja con 15 cifras: evita restos de cálculo como 600.6000000000001.
  if (typeof cell === 'number') return String(Number(cell.toPrecision(15)))
  return String(cell).replace(/\s+/g, ' ').trim()
}

/** Convierte la primera hoja de un .xlsx en texto CSV. La librería se carga solo al usarla. */
export async function excelToCsv(file: File): Promise<string> {
  const { readSheet } = await import('read-excel-file/browser')
  const [header, ...rows] = (await readSheet(file)).map((row) => row.map(cellText)).filter((row) => row.some(Boolean))
  if (!header) return ''
  // Un punto y coma en los encabezados se confundiría con el separador de columnas.
  return csvString([header.map((title) => title.replace(/[\s;]+/g, ' ')), ...rows])
}
