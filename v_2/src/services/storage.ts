import { PERSONAL_GROUP } from '../data/navigation'
import { createSeed } from '../data/seed'
import type { CrmViewMode, Database, PriceList, StoredDatabase, Theme } from '../types'
import { completeDatabase } from './migration'

export const DB_KEY = 'posi-erp-v1-2026'
/** Datos de quien entra con su cuenta. Van aparte de los de demostración para no mezclarlos nunca. */
const REAL_DB_KEY = 'posi-erp-real-v1'
export const dbKey = (real: boolean) => (real ? REAL_DB_KEY : DB_KEY)
const PRICE_LIST_KEY = 'posi-erp-price-list-v1'
const THEME_KEY = 'posi-erp-theme-v1'
const GROUPS_KEY = 'posi-erp-nav-v3'
const USER_KEY = 'posi-erp-user-v1'
const CRM_VIEW_KEY = 'posi-erp-crm-view-v3'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

function parse<T>(raw: string | null): T | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function parseDatabase(raw: string | null): Database | null {
  const stored = parse<StoredDatabase>(raw)
  return stored && completeDatabase(stored)
}

/** Base sin registros de ejemplo: solo conserva los parámetros iniciales. */
const createEmpty = (): StoredDatabase => ({
  ...createSeed(),
  products: [],
  suppliers: [],
  requests: [],
  sales: [],
  posts: [],
  campaigns: [],
  alerts: [],
  batches: [],
  providerRequests: [],
  customers: [],
  agreements: [],
  users: [],
})

/** Con cuentas reales (`real`) se empieza en limpio; en la demostración, con los datos de ejemplo. */
export const createDatabase = (real = false): Database => completeDatabase(real ? createEmpty() : createSeed())
export const loadDatabase = (real = false): Database => parseDatabase(read(dbKey(real))) ?? createDatabase(real)
/** Los usuarios reales viven en el servidor: no se copian al navegador. */
export const saveDatabase = (db: Database, real = false) =>
  write(dbKey(real), JSON.stringify(real ? { ...db, users: [] } : db))

/** Última lista de precios leída de la hoja; se usa mientras llega la nueva o si falla la conexión. */
export const loadPriceList = () => parse<PriceList>(read(PRICE_LIST_KEY))
export const savePriceList = (list: PriceList) => write(PRICE_LIST_KEY, JSON.stringify(list))

export const loadTheme = (): Theme => (read(THEME_KEY) === 'dark' ? 'dark' : 'light')
export const saveTheme = (theme: Theme) => write(THEME_KEY, theme)

/** Usuario elegido en «Ver como… (demo)». Es una preferencia de este navegador, no una sesión. */
export const loadUserId = () => read(USER_KEY) ?? ''
export const saveUserId = (id: string) => write(USER_KEY, id)

export function loadCrmView(): CrmViewMode {
  const value = read(CRM_VIEW_KEY)
  return value === 'table' || value === 'gantt' || value === 'calendar' ? value : 'kanban'
}
export const saveCrmView = (view: CrmViewMode) => write(CRM_VIEW_KEY, view)

/** Grupos abiertos del menú: el personal y, como máximo, un departamento. */
export function loadOpenGroups(): string[] {
  const saved = parse<unknown>(read(GROUPS_KEY))
  if (!Array.isArray(saved)) return [PERSONAL_GROUP]
  const names = saved.filter((g): g is string => typeof g === 'string')
  return [...names.filter((g) => g === PERSONAL_GROUP), ...names.filter((g) => g !== PERSONAL_GROUP).slice(-1)]
}
export const saveOpenGroups = (groups: string[]) => write(GROUPS_KEY, JSON.stringify(groups))
