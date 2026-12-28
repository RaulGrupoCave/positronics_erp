import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { PrintDocument } from '../components/shared/PrintDocument'
import { groupOf, PERSONAL_GROUP } from '../data/navigation'
import { createSeed } from '../data/seed'
import {
  DB_KEY,
  loadCrmView,
  loadDatabase,
  loadOpenGroups,
  loadTheme,
  parseDatabase,
  saveCrmView,
  saveDatabase,
  saveOpenGroups,
  saveTheme,
} from '../services/storage'
import type { Database, Overlay, QuoteDraft, ReqArea, ReqViewMode, Sale, SaleDoc, ViewId } from '../types'
import { currentMonth } from '../utils/dates'
import { ErpContext, type ErpContextValue } from './ErpContext'

const TOAST_MS = 3800

export function ErpProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState(loadDatabase)
  // Última versión de la base: evita perder cambios tras operaciones asíncronas (lectura de archivos).
  const latestDb = useRef(db)

  const [view, setView] = useState<ViewId>('dashboard')
  const [visit, setVisit] = useState(0)
  const [openGroups, setOpenGroups] = useState(loadOpenGroups)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const [overlayKey, setOverlayKey] = useState(0)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number | undefined>(undefined)
  const [theme, setTheme] = useState(loadTheme)
  const [printJob, setPrintJob] = useState<{ sale: Sale; doc: SaleDoc } | null>(null)

  const [crmView, setCrmView] = useState(loadCrmView)
  const [crmMonth, setCrmMonth] = useState(currentMonth)
  const [reqViews, setReqViews] = useState<Record<ReqArea, ReqViewMode>>({
    Marketing: 'kanban',
    Tecnología: 'kanban',
  })
  const [quote, setQuoteState] = useState<QuoteDraft>({
    clientId: '',
    client: '',
    owner: 'Carla',
    channel: 'Corporativo',
    lines: [],
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const hasOverlay = overlay !== null
  useEffect(() => {
    document.body.style.overflow = hasOverlay ? 'hidden' : ''
  }, [hasOverlay])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOverlay(null)
      setSidebarOpen(false)
    }
    // Sincroniza los cambios hechos en otra pestaña.
    const onStorage = (e: StorageEvent) => {
      const next = e.key === DB_KEY ? parseDatabase(e.newValue) : null
      if (!next) return
      latestDb.current = next
      setDb(next)
    }
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('storage', onStorage)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const notify = (message: string) => {
    window.clearTimeout(toastTimer.current)
    setToast(message)
    toastTimer.current = window.setTimeout(() => setToast(''), TOAST_MS)
  }

  const commit = (next: Database, message: string) => {
    latestDb.current = next
    setDb(next)
    notify(saveDatabase(next) ? message : 'No se pudo guardar: espacio local insuficiente.')
  }

  const updateGroups = (groups: string[]) => {
    setOpenGroups(groups)
    saveOpenGroups(groups)
  }
  /** Solo un departamento permanece abierto a la vez, además del espacio personal. */
  const openGroup = (name: string) =>
    updateGroups([...openGroups.filter((g) => g !== name && (name === PERSONAL_GROUP || g === PERSONAL_GROUP)), name])

  const navigate = (next: ViewId) => {
    setView(next)
    setVisit((n) => n + 1)
    const group = groupOf(next)
    if (group) openGroup(group)
    setOverlay(null)
    setSidebarOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const value: ErpContextValue = {
    db,
    save: (mutate, message) => {
      const draft = structuredClone(latestDb.current)
      mutate(draft)
      commit(draft, message)
    },
    resetDatabase: () => {
      commit(createSeed(), 'Datos de ejemplo restaurados.')
      navigate('dashboard')
    },
    view,
    visit,
    navigate,
    openGroups,
    toggleGroup: (name) =>
      openGroups.includes(name) ? updateGroups(openGroups.filter((g) => g !== name)) : openGroup(name),
    sidebarOpen,
    setSidebarOpen,
    overlay,
    overlayKey,
    openOverlay: (next) => {
      setOverlay(next)
      setOverlayKey((n) => n + 1)
    },
    closeOverlay: () => setOverlay(null),
    notify,
    toast,
    theme,
    toggleTheme: () => {
      const next = theme === 'dark' ? 'light' : 'dark'
      setTheme(next)
      saveTheme(next)
    },
    printDocument: (sale, doc) => {
      flushSync(() => setPrintJob({ sale, doc }))
      window.print()
      setPrintJob(null)
    },
    crmView,
    setCrmView: (next) => {
      setCrmView(next)
      saveCrmView(next)
    },
    crmMonth,
    setCrmMonth,
    reqViews,
    setReqView: (area, next) => setReqViews((prev) => ({ ...prev, [area]: next })),
    quote,
    setQuote: (patch) => setQuoteState((prev) => ({ ...prev, ...patch })),
  }

  return (
    <ErpContext value={value}>
      {children}
      {printJob && createPortal(<PrintDocument {...printJob} />, document.body)}
    </ErpContext>
  )
}
