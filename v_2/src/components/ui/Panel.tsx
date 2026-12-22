import type { MouseEvent, ReactNode } from 'react'
import { useErp } from '../../context/ErpContext'
import { Icon } from './Icon'

interface PanelProps {
  title: string
  subtitle: string
  /** drawer: panel lateral · modal: ventana centrada */
  kind?: 'drawer' | 'modal'
  children: ReactNode
}

export function Panel({ title, subtitle, kind = 'drawer', children }: PanelProps) {
  const { closeOverlay } = useErp()
  const Container = kind === 'drawer' ? 'aside' : 'div'
  const onBackdropClick = (e: MouseEvent) => {
    if (e.target === e.currentTarget) closeOverlay()
  }
  return (
    <div className={`${kind}-backdrop`} onClick={onBackdropClick}>
      <Container className={kind} role="dialog" aria-modal="true" aria-label={title}>
        <div className="drawer-header">
          <div>
            <h2>{title}</h2>
            <p className="sub">{subtitle}</p>
          </div>
          <button type="button" className="close-btn" aria-label="Cerrar" onClick={closeOverlay}>
            <Icon name="x" />
          </button>
        </div>
        {children}
      </Container>
    </div>
  )
}

export function PanelSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="drawer-section">
      {title && <h3>{title}</h3>}
      {children}
    </div>
  )
}
