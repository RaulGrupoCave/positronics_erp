import { useErp } from '../../context/ErpContext'
import { useSession } from '../../context/SessionContext'
import { viewTitle } from '../../data/navigation'
import { notificationCount } from '../../services/workload'
import { todayLong } from '../../utils/dates'
import { initials } from '../../utils/format'
import { Icon } from '../ui'

export function Header() {
  const { allData, insights, user, view, theme, toggleTheme, navigate, sidebarOpen, setSidebarOpen } = useErp()
  const { demo } = useSession()
  const isDark = theme === 'dark'
  const themeLabel = isDark ? 'Modo claro' : 'Modo oscuro'

  return (
    <header className="header">
      <div className="crumb">
        <button
          type="button"
          className="icon-button mobile-menu"
          aria-label="Abrir menú"
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          <Icon name="menu" />
        </button>
        <span className="mobile-hide">POSI ERP /</span>
        <strong>{viewTitle(view)}</strong>
      </div>
      <div className="head-actions">
        <span className="date">{todayLong()}</span>
        <span className="demo">
          {demo ? 'Datos de demostración · almacenamiento local' : 'Versión de pruebas · ventas y clientes compartidos'}
        </span>
        <button
          type="button"
          className="theme-toggle"
          title={themeLabel}
          aria-label={themeLabel}
          onClick={toggleTheme}
        >
          <Icon name={isDark ? 'sun' : 'moon'} />
          <span>{themeLabel}</span>
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="Notificaciones"
          onClick={() => navigate('inbox')}
        >
          <Icon name="bell" />
          {notificationCount(allData, user, insights.notices) > 0 && <span className="count-dot" />}
        </button>
        <div className="avatar" title={`${user.name} · ${user.role}`}>
          {initials(user.name)}
        </div>
      </div>
    </header>
  )
}
