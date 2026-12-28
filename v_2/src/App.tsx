import { useEffect, useReducer } from 'react'
import { Header } from './components/layout/Header'
import { Sidebar } from './components/layout/Sidebar'
import { ViewAsBar } from './components/layout/ViewAsBar'
import { Toast } from './components/layout/Toast'
import { useErp } from './context/ErpContext'
import { OverlayHost } from './overlays/OverlayHost'
import { PageRouter } from './pages/PageRouter'

const REFRESH_MS = 60000

function App() {
  const { visit, overlayKey } = useErp()

  // Recalcula plazos y vencimientos aunque no haya interacción.
  const [, refresh] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    const timer = setInterval(refresh, REFRESH_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <>
      <div className="shell">
        <Sidebar />
        <main className="workspace">
          <Header />
          <ViewAsBar />
          <div className="content">
            <PageRouter key={visit} />
          </div>
        </main>
      </div>
      <OverlayHost key={`overlay-${overlayKey}`} />
      <Toast />
    </>
  )
}

export default App
