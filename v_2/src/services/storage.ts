import { PERSONAL_GROUP } from '../data/navigation'
import { createSeed } from '../data/seed'
import type { CrmViewMode, Database, PriceList, StoredDatabase, Theme } from '../types'
import { completeDatabase } from './migration'

/** Datos de la demostración. Con cuentas reales, los datos están en el servidor y nunca en el navegador. */
export const DB_KEY = 'posi-erp-v1-2026'
/** Datos que las cuentas reales guardaban en el navegador antes de existir el servidor. */
const OLD_REAL_KEY = 'posi-erp-real-v1'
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

function remove(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    // Sin acceso al almacenamiento no hay nada que quitar.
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

export const createDatabase = (): Database => completeDatabase(createSeed())
export const loadDatabase = (): Database => parseDatabase(read(DB_KEY)) ?? createDatabase()
export const saveDatabase = (db: Database) => write(DB_KEY, JSON.stringify(db))

/** Copia que dejó en este equipo una versión anterior; nula si no hay ninguna. */
export const loadOldData = () => read(OLD_REAL_KEY)
export const deleteOldData = () => remove(OLD_REAL_KEY)

/** Última lista de precios leída de la hoja; solo se guarda en la demostración. */
export const loadPriceList = () => parse<PriceList>(read(PRICE_LIST_KEY))
export const savePriceList = (list: PriceList) => write(PRICE_LIST_KEY, JSON.stringify(list))
export const deletePriceList = () => remove(PRICE_LIST_KEY)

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
