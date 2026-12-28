import type { ViewId } from '../types'
import type { IconName } from './iconPaths'

export interface NavItem {
  /** 'requestNew' no es una vista: abre el formulario de requerimiento. */
  id: ViewId | 'requestNew'
  label: string
  icon: IconName
}

export interface NavGroup {
  name: string
  items: NavItem[]
}

export const PERSONAL_GROUP = 'ESPACIO PERSONAL'

export const navigation: NavGroup[] = [
  {
    name: PERSONAL_GROUP,
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'inbox', label: 'Bandeja de entrada', icon: 'inbox' },
      { id: 'calendar', label: 'Calendario', icon: 'calendar' },
      { id: 'tasks', label: 'Mis tareas', icon: 'list' },
      { id: 'requests', label: 'Requerimientos', icon: 'clipboard' },
      { id: 'requestNew', label: 'Solicitar requerimiento', icon: 'plus' },
      { id: 'approvals', label: 'Mis aprobaciones', icon: 'check' },
    ],
  },
  {
    name: 'COMERCIAL',
    items: [
      { id: 'crm', label: 'CRM y prospección', icon: 'users' },
      { id: 'customers', label: 'Clientes', icon: 'users' },
      { id: 'corporate', label: 'Clientes corporativos', icon: 'building' },
      { id: 'quote', label: 'Cotizador', icon: 'calculator' },
      { id: 'orders', label: 'Órdenes de compra', icon: 'cart' },
      { id: 'links', label: 'Enlaces de pago', icon: 'credit' },
      { id: 'agreements', label: 'Convenios empresariales', icon: 'building' },
      { id: 'after', label: 'Posventa', icon: 'heart' },
      { id: 'commissions', label: 'Metas y comisiones', icon: 'chart' },
    ],
  },
  {
    name: 'MARKETING',
    items: [
      { id: 'marketing', label: 'Control de requerimientos', icon: 'palette' },
      { id: 'cronopost', label: 'Cronopost', icon: 'calendar' },
      { id: 'campaigns', label: 'Campañas y pauta', icon: 'megaphone' },
    ],
  },
  {
    name: 'OPERACIONES',
    items: [
      { id: 'products', label: 'Productos y catálogo', icon: 'package' },
      { id: 'catalogUpdates', label: 'Actualización de costos', icon: 'upload' },
      { id: 'suppliers', label: 'Proveedores', icon: 'building' },
      { id: 'purchases', label: 'Compras y abastecimiento', icon: 'clipboard' },
      { id: 'warehouse', label: 'Bodega e inventario', icon: 'warehouse' },
      { id: 'dispatch', label: 'Despachos y seguimiento', icon: 'truck' },
    ],
  },
  {
    name: 'FINANCIERO',
    items: [
      { id: 'finance', label: 'Facturación electrónica', icon: 'receipt' },
      { id: 'credits', label: 'Créditos y cupos empresariales', icon: 'credit' },
      { id: 'financialApprovals', label: 'Aprobaciones financieras', icon: 'check' },
      { id: 'receivables', label: 'Cuentas por cobrar', icon: 'wallet' },
      { id: 'payables', label: 'Cuentas por pagar', icon: 'credit' },
      { id: 'treasury', label: 'Tesorería', icon: 'bank' },
      { id: 'conciliation', label: 'Conciliación de pagos', icon: 'wallet' },
      { id: 'adjustments', label: 'Anulaciones y notas de crédito', icon: 'receipt' },
      { id: 'returns', label: 'Devoluciones y reembolsos', icon: 'package' },
      { id: 'profit', label: 'Rentabilidad', icon: 'pie' },
    ],
  },
  {
    name: 'TECNOLOGÍA Y TIC',
    items: [
      { id: 'technology', label: 'Control de requerimientos', icon: 'code' },
      { id: 'ecommerce', label: 'Ecommerce', icon: 'cart' },
      { id: 'integrations', label: 'Integraciones', icon: 'workflow' },
      { id: 'support', label: 'Soporte tecnológico', icon: 'headphones' },
    ],
  },
  {
    name: 'ADMINISTRACIÓN',
    items: [
      { id: 'team', label: 'Equipo y productividad', icon: 'users' },
      { id: 'documents', label: 'Gestión documental', icon: 'folder' },
      { id: 'roles', label: 'Usuarios y permisos', icon: 'shield' },
      { id: 'settings', label: 'Configuraciones', icon: 'gear' },
    ],
  },
]

export function viewTitle(view: ViewId): string {
  if (view === 'marketing') return 'Marketing / Requerimientos'
  if (view === 'technology') return 'Tecnología / Requerimientos'
  return navigation.flatMap((g) => g.items).find((i) => i.id === view)?.label ?? 'Dashboard'
}

export function groupOf(view: ViewId): string | undefined {
  return navigation.find((g) => g.items.some((i) => i.id === view))?.name
}
