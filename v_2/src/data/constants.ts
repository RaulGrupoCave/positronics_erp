export const departments = ['Coordinación General', 'Comercial', 'Marketing', 'Operaciones', 'Financiero', 'Tecnología']

export const salesReps = ['Carla', 'Héctor', 'Luis', 'Lorena']
export const channels = ['Corporativo', 'Online', 'Catálogo', 'PosiEmpresa']

export const COMPANY = 'Empresa'
export const customerKinds = ['Persona natural', COMPANY]

/** Códigos de identificación fiscal con los que se guardan las fichas. */
export const ID_TYPE = { ruc: '04', cedula: '05', passport: '06', foreign: '08' } as const
export const idTypes: Record<string, string> = {
  [ID_TYPE.ruc]: 'RUC',
  [ID_TYPE.cedula]: 'Cédula',
  [ID_TYPE.passport]: 'Pasaporte',
  [ID_TYPE.foreign]: 'Identificación del exterior',
}

/** Aprobación simulada: la comparten créditos y condiciones de venta. */
export const APPROVED = 'Aprobado (demo)'
export const creditStatuses = ['En evaluación', APPROVED, 'Rechazado', 'Suspendido']
export const financeStatuses = ['Pendiente', 'En evaluación', APPROVED, 'Rechazado']

export const PAYMENT_MODE = {
  cash: 'Contado',
  credit: 'Crédito empresarial',
  advance: 'Anticipo y saldo',
  agreement: 'Convenio empresarial',
} as const
export const paymentModes: string[] = Object.values(PAYMENT_MODE)
export const billingOptions = [
  'Solicitud a Financiero',
  'Automática si es elegible (pendiente de integración)',
]

export const LINK_PURPOSE = { balance: 'Total / saldo', advance: 'Anticipo', installment: 'Cuota' } as const
export const linkPurposes: string[] = Object.values(LINK_PURPOSE)
export const paymentMethods = ['Transferencia', 'Kushki', 'Otro autorizado']

export const ADJUSTMENT_TYPE = {
  annulment: 'Anulación de factura',
  totalCredit: 'Nota de crédito total',
  partialCredit: 'Nota de crédito parcial',
  productReturn: 'Devolución de productos',
  refund: 'Reembolso',
  reinvoice: 'Refacturación',
  cancellation: 'Cancelación comercial antes de facturar',
} as const
export const adjustmentTypes: string[] = Object.values(ADJUSTMENT_TYPE)
/** Ajustes que reducen el valor facturado. */
export const INVOICE_CORRECTIONS: string[] = [
  ADJUSTMENT_TYPE.annulment,
  ADJUSTMENT_TYPE.totalCredit,
  ADJUSTMENT_TYPE.partialCredit,
]
export const RETURN_TYPES: string[] = [ADJUSTMENT_TYPE.productReturn, ADJUSTMENT_TYPE.refund]

export const ADJUSTMENT_REQUESTED = 'Solicitado'
export const ADJUSTMENT_CONFIRMED = 'Confirmado (demo)'
export const adjustmentDecisions = [ADJUSTMENT_CONFIRMED, 'Rechazado']

export const AGREEMENT_ACTIVE = 'Activo'
export const agreementTypes = ['Compra institucional', 'Beneficio colaboradores', 'Descuento de nómina']
export const agreementStatuses = ['Borrador', AGREEMENT_ACTIVE, 'Suspendido']

export const UNASSIGNED = 'Sin asignar'

interface SaleStage {
  name: string
  role: string
}

/** Las 14 etapas del flujo maestro de ventas y el área responsable de cada una. */
const saleStages: SaleStage[] = [
  { name: 'Prospección', role: 'Comercial' },
  { name: 'Visitas y reuniones', role: 'Comercial' },
  { name: 'Cotización', role: 'Comercial' },
  { name: 'Orden de compra', role: 'Comercial' },
  { name: 'Validación de compra', role: 'Compras' },
  { name: 'Órdenes de pedido', role: 'Compras' },
  { name: 'Facturación de compra', role: 'Compras' },
  { name: 'Facturación de venta', role: 'Financiero' },
  { name: 'Orden de despacho', role: 'Bodega' },
  { name: 'Seguimiento logístico', role: 'Bodega' },
  { name: 'Confirmación de entrega', role: 'Bodega' },
  { name: 'Posventa', role: 'Comercial' },
  { name: 'Liquidación y pago', role: 'Financiero' },
  { name: 'Cierre de operación', role: 'Financiero' },
]

export const stages = saleStages.map((s) => s.name)
export const stageRoles = saleStages.map((s) => s.role)

/** Posiciones de etapa con reglas propias. */
export const SALE_STAGE = {
  prospect: 0,
  visits: 1,
  quote: 2,
  order: 3,
  purchaseCheck: 4,
  supplierOrders: 5,
  purchaseInvoice: 6,
  saleInvoice: 7,
  dispatch: 8,
  delivery: 10,
  settlement: 12,
  closed: 13,
} as const

export const reqStages = [
  'Solicitud',
  'Aprobación',
  'Asignación',
  'Ejecución',
  'Revisión',
  'Aprobación final',
  'Entrega y cierre',
]

export const REQ_STAGE = {
  approval: 1,
  assignment: 2,
  execution: 3,
  review: 4,
  finalApproval: 5,
  delivered: 6,
} as const

export interface TeamMember {
  name: string
  department: string
  role: string
}

export const team: TeamMember[] = [
  { name: 'Carla', department: 'Comercial', role: 'Asesora corporativa' },
  { name: 'Héctor', department: 'Comercial', role: 'Asesor corporativo' },
  { name: 'Luis', department: 'Comercial', role: 'Asesor corporativo' },
  { name: 'Lorena', department: 'Comercial', role: 'Asesora digital' },
  { name: 'Diseñador 1', department: 'Marketing', role: 'Diseño multimedia' },
  { name: 'Diseñador 2', department: 'Marketing', role: 'Diseño multimedia' },
  { name: 'Creadora de contenido', department: 'Marketing', role: 'Contenido' },
  { name: 'Social Media Manager', department: 'Marketing', role: 'Social media' },
  { name: 'Compras', department: 'Operaciones', role: 'Abastecimiento' },
  { name: 'Bodega', department: 'Operaciones', role: 'Distribución' },
  { name: 'Financiero', department: 'Financiero', role: 'Control financiero' },
  { name: 'Desarrollador', department: 'Tecnología', role: 'Desarrollo digital' },
  { name: 'Especialista Ecommerce', department: 'Tecnología', role: 'Ecommerce' },
  { name: 'Soporte TI', department: 'Tecnología', role: 'Perfil propuesto' },
]

export const ownerOptions = [UNASSIGNED, ...team.map((m) => m.name)]
