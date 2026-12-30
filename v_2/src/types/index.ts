/** Número de veces que se guardó un registro compartido. Lo pone el servidor; no existe en la demostración. */
export type Revision = number

export interface LogEntry {
  at: string
  msg: string
  /** Nombre de quien lo registró; no existe en entradas antiguas. */
  by?: string
}

export interface Attachment {
  name: string
  data: string
}

/** Archivo de un requerimiento: con su contenido en la demostración o su identificador en el servidor. */
export interface RequestFile {
  name: string
  data?: string
  file?: string
}

export interface ProductValues {
  cost: number
  shipping: number
  price: number
  stock: number
}

export interface PriceChange {
  at: string
  old: ProductValues
  new: ProductValues
}

export interface Product extends ProductValues {
  id: string
  rev?: Revision
  sku: string
  name: string
  cat: string
  supplier: string
  last: string
  history: PriceChange[]
}

export interface Supplier {
  id: string
  rev?: Revision
  name: string
  email: string
  contact: string
  phone?: string
  terms: string
}

export interface Requirement {
  id: string
  title: string
  from: string
  to: string
  type: string
  owner: string
  due: string
  requestedDue?: string
  created: string
  createdAt?: string
  startedAt?: string
  closed?: string
  closedAt?: string
  stage: number
  priority: string
  description: string
  corrections?: number
  attachments?: RequestFile[]
  log: LogEntry[]
  /** Identificador del usuario que lo solicitó. */
  createdBy?: string
}

export interface SaleLine {
  sku: string
  name: string
  supplier: string
  cost: number
  shipping: number
  price: number
  qty: number
  /** La lista de precios no trae el costo: los ceros de `cost` y `shipping` no son reales. */
  costPending?: boolean
}

/** Producto de la hoja de precios. */
export interface PriceItem {
  code: string
  name: string
  /** Nulo si la hoja todavía no tiene un precio válido. */
  price: number | null
}

export interface PriceList {
  items: PriceItem[]
  /** Filas omitidas por estar incompletas o repetir un código. */
  skipped: number
  /** Momento de la última lectura correcta. */
  at: string
}

export interface Address {
  country: string
  province: string
  city: string
  street: string
  reference: string
  postal: string
}

export interface CreditReview {
  status: string
  limit: number
  days: number
  until: string
  note: string
  at: string
  by?: string
}

export interface Credit extends CreditReview {
  history: CreditReview[]
}

export interface Customer {
  id: string
  rev?: Revision
  kind: string
  /** Código del tipo de identificación; ver idTypes en data/constants. */
  idType: string
  taxId: string
  name: string
  email: string
  phone: string
  contact: string
  tradeName: string
  owner: string
  billing: Address
  sameAddress: boolean
  shipping: Address
  created: string
  updated: string
  credit?: Credit
}

export interface Agreement {
  id: string
  rev?: Revision
  name: string
  /** Identificador del cliente empresarial. */
  company: string
  type: string
  status: string
  until: string
  owner: string
  document: string
  terms: string
  rules: string
}

export interface QuoteTotals {
  subtotal: number
  discount: number
  shipping: number
  rate: number
  tax: number
  amount: number
}

export interface QuoteVersion {
  number: number
  at: string
  customer: Customer
  lines: SaleLine[]
  totals: QuoteTotals
  decision?: { status: string; evidence: string; at: string }
  /** Identificador del usuario que la guardó. */
  by?: string
}

/** Condiciones financieras; hasta que se registran solo existen los tres primeros campos. */
export interface Finance {
  mode: string
  status: string
  billing: string
  agreement?: string
  beneficiary?: string
  payer?: string
  advance?: number
  due?: string
  validUntil?: string
  note?: string
  supply?: boolean
  accepted?: boolean
  at?: string
}

export interface PaymentLink {
  id: string
  purpose: string
  amount: number
  until: string
  status: string
  created: string
  version: number
  provider: string
}

export interface Payment {
  id: string
  method: string
  reference: string
  amount: number
  date: string
  status: string
}

export interface Invoice {
  status: string
  amount: number
  reference: string
  customer: Customer | null
  at: string
}

export interface Adjustment {
  id: string
  type: string
  amount: number
  reason: string
  status: string
  at: string
  evidence?: string
  reviewed?: string
  requestedBy?: string
  reviewedBy?: string
}

/** Copia de los datos de la venta en el momento de generar un documento. */
export interface DocSnapshot {
  customerSnapshot?: Customer
  lines: SaleLine[]
  client: string
  amount: number
  quoteTotals?: QuoteTotals
}

export interface SaleDoc {
  name: string
  type: string
  /** Contenido del adjunto; solo en la demostración, donde no hay servidor. */
  data?: string
  /** Identificador del adjunto guardado en el servidor. */
  file?: string
  filename?: string
  version?: number
  snapshot?: DocSnapshot
}

export interface SaleActivity {
  type: string
  at: string
  next: string
  note: string
}

export interface Sale {
  id: string
  rev?: Revision
  client: string
  /** Cédula de operaciones anteriores a las fichas de cliente; solo sirve para prellenarlas. */
  clientId?: string
  customerId?: string
  /** Copia de la ficha al vincularla: no cambia si después se edita el cliente. */
  customerSnapshot?: Customer
  channel: string
  owner: string
  stage: number
  amount: number
  cost: number
  paid: number
  supplierPaid?: number
  created: string
  targetDate?: string
  closed?: string
  closedAt?: string
  cancelled?: boolean
  lines: SaleLine[]
  docs: SaleDoc[]
  activities?: SaleActivity[]
  log: LogEntry[]
  quoteTotals?: QuoteTotals
  versions: QuoteVersion[]
  finance: Finance
  links: PaymentLink[]
  payments: Payment[]
  invoice?: Invoice
  adjustments: Adjustment[]
}

/** state: 0 planificación · 1 aprobado Marketing · 2 aprobado General · 3 publicado */
export interface Post {
  id: string
  title: string
  network: string
  date: string
  owner: string
  state: number
  format: string
  copy: string
  reqId: string | null
  createdBy?: string
  /** Quienes dieron la primera y la segunda aprobación. */
  approvedBy?: string[]
}

export interface Campaign {
  id: string
  rev?: Revision
  name: string
  platform: string
  spend: number
  leads: number
  sales: number
}

export interface CostAlert {
  id: string
  sku: string
  name: string
  supplier: string
  kind?: string
  old: number
  new: number
  at: string
  read: boolean
}

export interface ImportBatch {
  id: string
  date: string
  source: string
  updated: number
  added: number
  changes: number
}

export interface ProviderRequest {
  id: string
  supplier: string
  due: string
  created: string
  message: string
  count: number
  skus: string[]
  updatedSkus?: string[]
  status: string
}

export interface Settings {
  rev?: Revision
  days: number
  threshold: number
  margin: number
}

/**
 * Ficha de un colaborador. Con el servidor conectado es su cuenta de acceso; en la demostración
 * local no lo es, y el rol solo ordena lo que se muestra.
 */
export interface User {
  id: string
  /** Número de cédula: es el usuario con el que entra. Vacío si quien consulta no administra cuentas. */
  nationalId: string
  /** Único: identifica al responsable en ventas, clientes, requerimientos y publicaciones. */
  name: string
  email: string
  department: string
  role: string
  position: string
  active: boolean
}

export interface Database {
  products: Product[]
  suppliers: Supplier[]
  requests: Requirement[]
  sales: Sale[]
  posts: Post[]
  campaigns: Campaign[]
  alerts: CostAlert[]
  batches: ImportBatch[]
  providerRequests: ProviderRequest[]
  settings: Settings
  customers: Customer[]
  agreements: Agreement[]
  users: User[]
}

type SaleAdditions = 'versions' | 'finance' | 'links' | 'payments' | 'adjustments'
export type StoredSale = Omit<Sale, SaleAdditions> & Partial<Pick<Sale, SaleAdditions>>

type WithoutId<T extends { id: string }> = Omit<T, 'id'> & { id?: string }

/** Base guardada por cualquier versión: puede no tener los datos añadidos después. */
export type StoredDatabase = Omit<
  Database,
  'sales' | 'customers' | 'agreements' | 'users' | 'suppliers' | 'campaigns' | 'batches'
> &
  Partial<Pick<Database, 'customers' | 'agreements' | 'users'>> & {
    sales: StoredSale[]
    suppliers: WithoutId<Supplier>[]
    campaigns: WithoutId<Campaign>[]
    batches: WithoutId<ImportBatch>[]
  }

export type Theme = 'light' | 'dark'

export type ViewId =
  | 'dashboard'
  | 'inbox'
  | 'calendar'
  | 'tasks'
  | 'requests'
  | 'approvals'
  | 'crm'
  | 'customers'
  | 'corporate'
  | 'quote'
  | 'orders'
  | 'links'
  | 'agreements'
  | 'after'
  | 'commissions'
  | 'marketing'
  | 'cronopost'
  | 'campaigns'
  | 'products'
  | 'catalogUpdates'
  | 'suppliers'
  | 'purchases'
  | 'warehouse'
  | 'dispatch'
  | 'finance'
  | 'credits'
  | 'financialApprovals'
  | 'receivables'
  | 'payables'
  | 'treasury'
  | 'conciliation'
  | 'adjustments'
  | 'returns'
  | 'profit'
  | 'technology'
  | 'ecommerce'
  | 'integrations'
  | 'support'
  | 'team'
  | 'documents'
  | 'roles'
  | 'settings'

export type CrmViewMode = 'kanban' | 'table' | 'gantt' | 'calendar'
export type ReqViewMode = 'kanban' | 'table'
export type ReqArea = 'Marketing' | 'Tecnología'

export interface QuoteDraft {
  /** Operación que se está revisando; vacío si la cotización es nueva. */
  reviseId: string
  /** Versión de esa operación al empezar a revisarla. */
  reviseRev?: number
  /** Identificación escrita en el buscador. */
  taxId: string
  /** Ficha seleccionada; vacío si todavía no hay ninguna. */
  customerId: string
  owner: string
  channel: string
  lines: SaleLine[]
  /** Importes y porcentaje tal como se escriben en el formulario; vacío equivale a cero. */
  discount: string
  shipping: string
  rate: string
}

/** A dónde se vuelve después de guardar una ficha de cliente. */
export type CustomerReturn =
  | { to: 'quote' }
  | { to: 'sale-new'; draft: Record<string, string> }
  | { to: 'sale'; id: string }

export type CustomerPrefill = Partial<Pick<Customer, 'name' | 'idType' | 'taxId'>>

/** Paneles laterales y modales que puede abrir la aplicación. */
export type Overlay =
  | { type: 'req-new' }
  | { type: 'req-detail'; id: string }
  | { type: 'product'; id?: string }
  | { type: 'import' }
  | { type: 'supplier'; name?: string }
  | { type: 'supplier-request'; supplier?: string }
  | { type: 'provider-package'; id: string }
  | { type: 'customer-form'; id?: string; prefill?: CustomerPrefill; back?: CustomerReturn }
  | { type: 'customer-detail'; id: string }
  | { type: 'customer-link'; saleId: string }
  | { type: 'sale-new'; customerId?: string; draft?: Record<string, string> }
  | { type: 'sale-detail'; id: string }
  | { type: 'quote-preview'; id: string }
  | { type: 'credit-form'; customerId: string }
  | { type: 'agreement-form'; id?: string }
  | { type: 'finance-form'; saleId: string }
  | { type: 'payment-link'; saleId: string }
  | { type: 'payment-form'; saleId: string }
  | { type: 'invoice-form'; saleId: string }
  | { type: 'adjustment-form'; saleId: string }
  | { type: 'adjustment-detail'; saleId: string; id: string }
  | { type: 'post-new' }
  | { type: 'post-detail'; id: string }
  | { type: 'campaign'; id?: string }
  | { type: 'user-form'; id?: string }
  | { type: 'password-form' }
