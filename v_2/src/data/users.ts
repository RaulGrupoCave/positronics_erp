import type { User } from '../types'

export const ROLE = {
  coordinator: 'Coordinación General',
  manager: 'Gerente',
  sales: 'Comercial',
  marketing: 'Marketing',
  purchases: 'Compras',
  warehouse: 'Bodega',
  finance: 'Financiero',
  technology: 'Tecnología',
} as const
export const userRoles: string[] = Object.values(ROLE)

/** Área a la que pertenece cada rol. Un gerente dirige el área de su ficha. */
export const roleAreas: Record<string, string> = {
  [ROLE.coordinator]: 'Coordinación General',
  [ROLE.sales]: 'Comercial',
  [ROLE.marketing]: 'Marketing',
  [ROLE.purchases]: 'Operaciones',
  [ROLE.warehouse]: 'Operaciones',
  [ROLE.finance]: 'Financiero',
  [ROLE.technology]: 'Tecnología',
}

/** Resumen de services/permissions.ts para la pantalla «Usuarios y permisos». */
export const permissionMatrix = [
  [ROLE.coordinator, 'Todo, incluidos usuarios y configuración', 'Todo, salvo lo que solicitó', '—'],
  [ROLE.manager, 'Lo mismo que los roles de su área', 'Requerimientos y procesos de su área', 'Las otras áreas'],
  [ROLE.sales, 'Clientes, cotizaciones y sus ventas', '—', 'Ventas de otros asesores, costos y márgenes'],
  [ROLE.marketing, 'Cronopost, campañas y sus requerimientos', '—', 'Ventas, costos y márgenes'],
  [ROLE.purchases, 'Productos, costos, proveedores y etapas de compra', 'Validación de compra', 'Pantallas de Financiero'],
  [ROLE.warehouse, 'Despachos, guías y entregas', '—', 'Precios, costos y ventas antes del despacho'],
  [ROLE.finance, 'Cobros, facturas, créditos y convenios', 'Crédito, condiciones y ajustes', 'Edición del catálogo'],
  [ROLE.technology, 'Sus requerimientos', '—', 'Ventas, costos y márgenes'],
]

/** Estados de la ficha, en este orden: activo e inactivo. En la demostración llevan su marca. */
export const userStatuses = (demo: boolean) => (demo ? ['Activo (demo)', 'Inactivo (demo)'] : ['Activo', 'Inactivo'])

/** Cédula inventada pero con formato válido, para las fichas de ejemplo. */
export function demoNationalId(index: number): string {
  const body = `17${String(index).padStart(7, '0')}`
  const total = [...body].reduce((acc, char, i) => {
    const doubled = i % 2 === 0 ? Number(char) * 2 : Number(char)
    return acc + (doubled > 9 ? doubled - 9 : doubled)
  }, 0)
  return `${body}${(10 - (total % 10)) % 10}`
}

/** Usuarios de ejemplo con cédulas y correos inventados. Se añaden a los datos guardados que no los tienen. */
export const demoUsers = (): User[] =>
  [
    ['Carla', 'carla', 'Comercial', 'Comercial', 'Asesora corporativa'],
    ['Héctor', 'hector', 'Comercial', 'Comercial', 'Asesor corporativo'],
    ['Luis', 'luis', 'Comercial', 'Comercial', 'Asesor corporativo'],
    ['Lorena', 'lorena', 'Comercial', 'Comercial', 'Asesora digital'],
    ['Diseñador 1', 'diseno1', 'Marketing', 'Marketing', 'Diseño multimedia'],
    ['Diseñador 2', 'diseno2', 'Marketing', 'Marketing', 'Diseño multimedia'],
    ['Creadora de contenido', 'contenido', 'Marketing', 'Marketing', 'Contenido'],
    ['Social Media Manager', 'social', 'Marketing', 'Marketing', 'Social media'],
    ['Compras', 'compras', 'Operaciones', 'Compras', 'Abastecimiento'],
    ['Bodega', 'bodega', 'Operaciones', 'Bodega', 'Distribución'],
    ['Financiero', 'financiero', 'Financiero', 'Financiero', 'Control financiero'],
    ['Desarrollador', 'desarrollo', 'Tecnología', 'Tecnología', 'Desarrollo digital'],
    ['Especialista Ecommerce', 'ecommerce', 'Tecnología', 'Tecnología', 'Ecommerce'],
    ['Soporte TI', 'soporte', 'Tecnología', 'Tecnología', 'Perfil propuesto'],
    ['Carlos Cárdenas', 'coordinacion', 'Coordinación General', 'Coordinación General', 'Coordinación General'],
    ['Gerente Comercial', 'gerencia.comercial', 'Comercial', 'Gerente', 'Gerencia'],
    ['Gerente Marketing', 'gerencia.marketing', 'Marketing', 'Gerente', 'Gerencia'],
    ['Gerente Operaciones', 'gerencia.operaciones', 'Operaciones', 'Gerente', 'Gerencia'],
    ['Gerente Financiero', 'gerencia.financiera', 'Financiero', 'Gerente', 'Gerencia'],
    ['Gerente Tecnología', 'gerencia.tecnologia', 'Tecnología', 'Gerente', 'Gerencia'],
  ].map(([name, mailbox, department, role, position], i) => ({
    id: `USR-${String(i + 1).padStart(3, '0')}`,
    nationalId: demoNationalId(i + 1),
    name,
    email: `${mailbox}@posi.example`,
    department,
    role,
    position,
    active: true,
  }))
