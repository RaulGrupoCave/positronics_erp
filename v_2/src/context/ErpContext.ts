import { createContext, useContext } from 'react'
import type { Guard } from '../services/permissions'
import type {
  CrmViewMode,
  Database,
  Overlay,
  QuoteDraft,
  ReqArea,
  ReqViewMode,
  Sale,
  SaleDoc,
  Theme,
  User,
  ViewId,
} from '../types'

export interface ErpContextValue {
  /** Datos para mostrar: solo incluye las ventas que puede ver el usuario actual. */
  db: Database
  /** Todos los datos. Solo para validar reglas que dependen de otras ventas, como cupos o referencias. */
  allData: Database
  /**
   * Comprueba el permiso, modifica una copia de todos los datos, registra el autor y la guarda.
   * Si no hay permiso, muestra el motivo, no cambia nada y devuelve falso.
   */
  save: (guard: Guard, mutate: (draft: Database) => void, message: string) => boolean

  /** Usuario elegido en «Ver como… (demo)». */
  user: User
  viewAs: (id: string) => void
  can: (guard: Guard) => boolean
  canView: (view: ViewId) => boolean
  resetDatabase: () => void

  view: ViewId
  /** Cambia en cada navegación; reinicia los filtros de la página. */
  visit: number
  navigate: (view: ViewId) => void
  openGroups: string[]
  toggleGroup: (name: string) => void
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void

  overlay: Overlay | null
  /** Cambia en cada apertura; reinicia los formularios del panel. */
  overlayKey: number
  openOverlay: (overlay: Overlay) => void
  closeOverlay: () => void

  notify: (message: string) => void
  toast: string
  theme: Theme
  toggleTheme: () => void
  printDocument: (sale: Sale, doc: SaleDoc) => void

  crmView: CrmViewMode
  setCrmView: (view: CrmViewMode) => void
  crmMonth: string
  setCrmMonth: (month: string) => void
  reqViews: Record<ReqArea, ReqViewMode>
  setReqView: (area: ReqArea, view: ReqViewMode) => void
  quote: QuoteDraft
  setQuote: (patch: Partial<QuoteDraft>) => void
}

export const ErpContext = createContext<ErpContextValue | null>(null)

export function useErp(): ErpContextValue {
  const value = useContext(ErpContext)
  if (!value) throw new Error('useErp debe usarse dentro de ErpProvider')
  return value
}
