export interface LogEntry {
  at: string
  msg: string
}

export interface Attachment {
  name: string
  data: string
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
  sku: string
  name: string
  cat: string
  supplier: string
  last: string
  history: PriceChange[]
}

export interface Supplier {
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
  attachments?: Attachment[]
  log: LogEntry[]
}

export interface SaleLine {
  sku: string
  name: string
  supplier: string
  cost: number
  shipping: number
  price: number
  qty: number
}

export interface SaleDoc {
  name: string
  type: string
  data?: string
  filename?: string
}

export interface SaleActivity {
  type: string
  at: string
  next: string
  note: string
}

export interface Sale {
  id: string
  client: string
  /** Número de cédula; falta en las operaciones registradas sin ella. */
  clientId?: string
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
}

export interface Campaign {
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
  days: number
  threshold: number
  margin: number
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
  | 'quote'
  | 'orders'
  | 'after'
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
  | 'receivables'
  | 'payables'
  | 'treasury'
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
  clientId: string
  client: string
  owner: string
  channel: string
  lines: SaleLine[]
}

/** Paneles laterales y modales que puede abrir la aplicación. */
export type Overlay =
  | { type: 'req-new' }
  | { type: 'req-detail'; id: string }
  | { type: 'product'; id?: string }
  | { type: 'import' }
  | { type: 'supplier'; name?: string }
  | { type: 'supplier-request'; supplier?: string }
  | { type: 'provider-package'; id: string }
  | { type: 'sale-new' }
  | { type: 'sale-detail'; id: string }
  | { type: 'post-new' }
  | { type: 'post-detail'; id: string }
  | { type: 'campaign'; index?: number }
