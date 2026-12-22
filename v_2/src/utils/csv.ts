export function csvString(rows: (string | number | undefined)[][]): string {
  return rows.map((r) => r.map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')
}

/** Lee texto delimitado por tabulador, punto y coma o coma, con soporte de comillas. */
export function parseDelimited(text: string): string[][] {
  const str = text.trim().replace(/^\uFEFF/, '')
  const first = str.split(/\r?\n/)[0]
  const sep = first.includes('\t') ? '\t' : first.includes(';') ? ';' : ','
  const rows: string[][] = []
  let row: string[] = []
  let part = ''
  let quoted = false

  const endRow = () => {
    row.push(part.trim())
    if (row.some(Boolean)) rows.push(row)
    row = []
    part = ''
  }

  for (let i = 0; i < str.length; i++) {
    const c = str[i]
    if (c === '"') {
      if (quoted && str[i + 1] === '"') {
        part += '"'
        i++
      } else quoted = !quoted
    } else if (c === sep && !quoted) {
      row.push(part.trim())
      part = ''
    } else if ((c === '\n' || c === '\r') && !quoted) {
      if (c === '\r' && str[i + 1] === '\n') i++
      endRow()
    } else part += c
  }
  endRow()
  return rows
}

/** Convierte números con formato 1.234,56 o 1,234.56. null = vacío, NaN = inválido. */
export function parseNumber(value: string): number | null {
  if (value.trim() === '') return null
  let x = value.trim().replace(/[$\s]/g, '')
  if (x.includes(',') && !x.includes('.')) x = x.replace(',', '.')
  else if (x.includes(',') && x.includes('.')) {
    x = x.lastIndexOf(',') > x.lastIndexOf('.') ? x.replace(/\./g, '').replace(',', '.') : x.replace(/,/g, '')
  }
  return Number.isFinite(Number(x)) ? Number(x) : NaN
}
