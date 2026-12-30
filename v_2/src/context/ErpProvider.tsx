import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { PrintDocument } from '../components/shared/PrintDocument'
import { groupOf, PERSONAL_GROUP } from '../data/navigation'
import { signChanges } from '../services/audit'
import { applyOperation } from '../services/operations'
import { canOpenView, visibleData, type Guard } from '../services/permissions'
import { emptyQuote } from '../services/quotes'
import { insightsFor } from '../services/sharedData'
import {
  createDatabase,
  dbKey,
  loadCrmView,
  loadDatabase,
  loadOpenGroups,
  loadTheme,
  loadUserId,
  parseDatabase,
  saveCrmView,
  saveDatabase,
  saveOpenGroups,
  saveTheme,
  saveUserId,
} from '../services/storage'
import { assignableReps, currentUser } from '../services/users'
import type { Database, Overlay, QuoteDraft, ReqArea, ReqViewMode, Sale, SaleDoc, ViewId } from '../types'
import { currentMonth } from '../utils/dates'
import { ErpContext, type ErpContextValue } from './ErpContext'
import { useSession } from './SessionContext'
import { useSharedData } from './useSharedData'

const TOAST_MS = 3800

export function ErpProvider({ children }: { children: ReactNode }) {
  const session = useSession()
  /** Con cuentas reales, los usuarios y quién está usando la aplicación los decide el servidor. */
  const real = !session.demo
  const [localData, setAllData] = useState(() => loadDatabase(real))
  // Última versión de la base: evita perder cambios tras operaciones asíncronas (lectura de archivos).
  const latestDb = useRef(localData)
  const serverUsers = session.users
  const { refresh: refreshSession } = session
  const onExpired = useCallback(() => void refreshSession(), [refreshSession])
  const shared = useSharedData(real, onExpired)
  // Las ventas guardadas en este navegador antes de existir el servidor se conservan, pero no se muestran.
  const allData = useMemo((): Database => {
    if (!real) return localData
    const { sales, customers, agreements } = shared.data
    return { ...localData, sales, customers, agreements, users: serverUsers }
  }, [real, localData, serverUsers, shared.data])
  const [userId, setUserId] = useState(loadUserId)
  const account = real ? (serverUsers.find((u) => u.id === session.account?.id) ?? session.account) : null
  const user = account ?? currentUser(allData, userId)
  const db = useMemo(() => visibleData(allData, user), [allData, user])
  const insights = useMemo(
    () => (real ? shared.data.insights : insightsFor(allData, user)),
    [real, shared.data, allData, user],
  )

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
  const newQuote = (owner: string): QuoteDraft => ({ ...emptyQuote(), owner, channel: 'Corporativo' })
  const [quote, setQuoteState] = useState(() => newQuote(assignableReps(allData, user)[0] ?? ''))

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
      const next = e.key === dbKey(real) ? parseDatabase(e.newValue) : null
      if (!next) return
      latestDb.current = next
      setAllData(next)
    }
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('storage', onStorage)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('storage', onStorage)
    }
  }, [real])

  const notify = (message: string) => {
    window.clearTimeout(toastTimer.current)
    setToast(message)
    toastTimer.current = window.setTimeout(() => setToast(''), TOAST_MS)
  }

  const commit = (next: Database, message: string) => {
    latestDb.current = next
    setAllData(next)
    notify(saveDatabase(next, real) ? message : 'No se pudo guardar: espacio local insuficiente.')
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
    allData,
    insights,
    sync: shared.sync,
    refreshShared: shared.refresh,
    run: async (operation, message) => {
      if (real) {
        const problem = await shared.send(operation)
        if (!problem) notify(message)
        return problem
      }
      const latest = latestDb.current
      const draft = structuredClone(latest)
      const problem = applyOperation(draft, user, operation)
      if (problem) return problem
      signChanges(latest, draft, user)
      commit(draft, message)
      return ''
    },
    save: (guard, mutate, message) => {
      const latest = real ? { ...latestDb.current, users: serverUsers } : latestDb.current
      const problem = guard(latest, user)
      if (problem) {
        notify(problem)
        return false
      }
      const draft = structuredClone(latest)
      mutate(draft)
      signChanges(latest, draft, user)
      commit(draft, message)
      return true
    },
    user,
    viewAs: (id) => {
      // Con cuentas reales nadie puede hacerse pasar por otra persona.
      if (real) return
      const next = currentUser(allData, id)
      setUserId(next.id)
      saveUserId(next.id)
      // El borrador de cotización puede incluir ventas o costos que el nuevo usuario no debe ver.
      setQuoteState(newQuote(assignableReps(allData, next)[0] ?? ''))
      navigate('dashboard')
      notify(`Ahora ves la demo como ${next.name}.`)
    },
    can: (guard: Guard) => !guard(allData, user),
    canView: (next) => canOpenView(user, next),
    resetDatabase: () => {
      // Los datos de ejemplo solo existen en la demostración.
      if (real || !canOpenView(user, 'settings')) return
      commit(createDatabase(), 'Datos de ejemplo restaurados.')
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
