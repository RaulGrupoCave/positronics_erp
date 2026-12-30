const currency = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
const decimal = new Intl.NumberFormat('es-EC', { maximumFractionDigits: 1 })

export const money = (n: number) => currency.format(Number(n) || 0)
export const num = (n: number) => decimal.format(Number(n) || 0)

/** Redondeo único para importes: dos decimales. */
export const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

export const sum = <T>(items: T[], pick: (item: T) => number) => items.reduce((acc, item) => acc + pick(item), 0)

export const unique = <T>(items: T[]) => [...new Set(items)]

/** Normaliza texto para comparar sin tildes, mayúsculas ni símbolos. */
export const normalize = (s: string) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, '')
    .trim()

export const initials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

export const matches = (search: string, ...values: string[]) =>
  !search || values.join(' ').toLowerCase().includes(search.toLowerCase())

export const uidSeed = () =>
  `${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`
export const uid = (prefix: string, seed = uidSeed()) => `${prefix}-${seed}`
/** Identificador más largo, para crear muchos registros en el mismo instante sin que se repitan. */
export const bulkUid = (prefix: string) =>
  `${uid(prefix)}-${Math.random().toString(36).slice(2, 12).toUpperCase().padEnd(10, '0')}`
