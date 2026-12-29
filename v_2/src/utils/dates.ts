const DAY_MS = 86400000

/** Día local de un momento, en formato YYYY-MM-DD. */
export const dayOf = (d: Date) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')

/** Fecha local en formato YYYY-MM-DD, con desplazamiento opcional en días. */
export function iso(offset = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return dayOf(d)
}

export const stamp = () => new Date().toISOString()

export const dateLabel = (date?: string) =>
  date
    ? new Date(date + 'T12:00:00').toLocaleDateString('es-EC', { day: '2-digit', month: 'short' })
    : 'Sin fecha'

/** Fecha con año, para vigencias y vencimientos que pueden caer en otro año. */
export const fullDateLabel = (date?: string) =>
  date
    ? new Date(date + 'T12:00:00').toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })
    : 'Sin fecha'

export const monthShort = (date: string) =>
  new Date(date + 'T12:00:00').toLocaleDateString('es-EC', { month: 'short' })

export const dateTimeLabel = (at: string) => new Date(at).toLocaleString('es-EC')

export const todayLong = () =>
  new Date().toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' })

export const daysSince = (date: string) =>
  Math.max(
    0,
    Math.floor((new Date(iso() + 'T12:00:00').getTime() - new Date(date + 'T12:00:00').getTime()) / DAY_MS),
  )

export const daysBetween = (from: string, to: string) =>
  Math.max(0, (new Date(to).getTime() - new Date(from).getTime()) / DAY_MS)

/** Milisegundos UTC del inicio del día; NaN si no hay fecha. */
export const utcDay = (date?: string) => (date ? Date.parse(date.slice(0, 10) + 'T00:00:00Z') : NaN)

export const currentMonth = () => iso().slice(0, 7)

export interface MonthInfo {
  start: number
  end: number
  days: number
  label: string
}

export function monthInfo(value: string): MonthInfo {
  const [year, month] = value.split('-').map(Number)
  const start = Date.UTC(year, month - 1, 1)
  const end = Date.UTC(year, month, 1)
  return {
    start,
    end,
    days: Math.round((end - start) / DAY_MS),
    label: new Date(start).toLocaleDateString('es-EC', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
  }
}

export function shiftMonth(value: string, by: number): string {
  const [year, month] = value.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1 + by, 1)).toISOString().slice(0, 7)
}

export { DAY_MS }
