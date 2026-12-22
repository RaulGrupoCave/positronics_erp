import { createContext, useContext } from 'react'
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
  ViewId,
} from '../types'

export interface ErpContextValue {
  db: Database
  /** Modifica una copia de la base, la guarda y muestra el mensaje si se pudo persistir. */
  save: (mutate: (draft: Database) => void, message: string) => void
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
