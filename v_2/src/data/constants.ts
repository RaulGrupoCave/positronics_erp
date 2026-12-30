export const departments = ['Coordinación General', 'Comercial', 'Marketing', 'Operaciones', 'Financiero', 'Tecnología']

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
export const ADJUSTMENT_REJECTED = 'Rechazado'
export const adjustmentDecisions = [ADJUSTMENT_CONFIRMED, ADJUSTMENT_REJECTED]

export const AGREEMENT_ACTIVE = 'Activo'
export const agreementTypes = ['Compra institucional', 'Beneficio colaboradores', 'Descuento de nómina']
export const agreementStatuses = ['Borrador', AGREEMENT_ACTIVE, 'Suspendido']

export const UNASSIGNED = 'Sin asignar'
/** Proveedor de los productos de la hoja de precios, que no lo indica. */
export const UNASSIGNED_SUPPLIER = 'Por asignar'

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

/** Días sin movimientos a partir de los que una venta se considera detenida. */
export const STALLED_DAYS = 7
/** Días de vigencia que recibe cada versión de una cotización al guardarla. */
export const QUOTE_VALID_DAYS = 14
/** Días de antelación con los que se avisa de una cotización por vencer. */
export const QUOTE_WARNING_DAYS = 3

/** Actividades que completan la prospección. */
export const VISIT_ACTIVITIES = ['Visita', 'Reunión']
export const activityTypes = ['Comentario', 'Llamada', ...VISIT_ACTIVITIES, 'Seguimiento', 'Posventa']

export const reqPriorities = ['Normal', 'Alta', 'Crítica']
export const postNetworks = ['Instagram', 'Facebook', 'TikTok', 'Meta Ads', 'Google Ads', 'Otros']
export const campaignPlatforms = ['Meta Ads', 'Google Ads', 'TikTok Ads', 'Otros']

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
