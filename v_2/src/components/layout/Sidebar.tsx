import { useErp } from '../../context/ErpContext'
import { navigation, type NavGroup, type NavItem } from '../../data/navigation'
import { notificationCount } from '../../services/workload'
import { initials } from '../../utils/format'
import { Icon } from '../ui'

function NavButton({ item }: { item: NavItem }) {
  const { allData, insights, user, view, navigate, openOverlay, setSidebarOpen } = useErp()
  const isActive = view === item.id
  const count = item.id === 'inbox' ? notificationCount(allData, user, insights.notices) : 0

  const onClick = () => {
    if (item.id === 'requestNew') {
      setSidebarOpen(false)
      openOverlay({ type: 'req-new' })
    } else navigate(item.id)
  }

  return (
    <button
      type="button"
      className={isActive ? 'nav-button active' : 'nav-button'}
      aria-current={isActive ? 'page' : undefined}
      onClick={onClick}
    >
      <Icon name={item.icon} />
      {item.label}
      {count > 0 && <span className="nav-count">{count}</span>}
    </button>
  )
}

function NavSection({ group, id }: { group: NavGroup; id: string }) {
  const { view, openGroups, toggleGroup } = useErp()
  const isOpen = openGroups.includes(group.name)
  const containsActive = group.items.some((item) => item.id === view)
  const className = ['nav-section', containsActive && 'contains-active', isOpen && 'expanded']
    .filter(Boolean)
    .join(' ')

  return (
    <section className={className}>
      <button
        type="button"
        className="nav-group nav-group-toggle"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => toggleGroup(group.name)}
      >
        <span>{group.name}</span>
        <Icon name="chevron" />
      </button>
      <div className="nav-items" id={id} hidden={!isOpen}>
        {group.items.map((item) => (
          <NavButton key={item.id} item={item} />
        ))}
      </div>
    </section>
  )
}

export function Sidebar() {
  const { user, canView, sidebarOpen, setSidebarOpen } = useErp()
  const groups = navigation
    .map((group) => ({ ...group, items: group.items.filter((i) => i.id === 'requestNew' || canView(i.id)) }))
    .filter((group) => group.items.length)
  return (
    <>
      <aside className={sidebarOpen ? 'sidebar open' : 'sidebar'}>
        <div className="brand">
          <img className="brand-icon" src="/posi-logo.png" alt="Logo oficial Posi" />
          <div className="brand-word">
            posi<span>.</span>
          </div>
          <div className="erp-mark">ERP</div>
        </div>
        {groups.map((group, i) => (
          <NavSection key={group.name} group={group} id={`nav-group-${i}`} />
        ))}
        <div className="side-foot">
          <div className="avatar">{initials(user.name)}</div>
          <div>
            <strong>{user.name}</strong>
            <br />
            {user.role}
          </div>
        </div>
      </aside>
      {sidebarOpen && <div className="nav-shade" onClick={() => setSidebarOpen(false)} />}
    </>
  )
}
