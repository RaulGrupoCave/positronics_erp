import {
  campaignPlatforms,
  departments,
  postNetworks,
  REQ_STAGE,
  reqPriorities,
  reqStages,
  UNASSIGNED,
} from '../data/constants'
import { ROLE } from '../data/users'
import type { Campaign, Product, Requirement } from '../types'
import { dateLabel, iso, stamp } from '../utils/dates'
import { isEmail, normalize, uid, unique } from '../utils/format'
import { analyzeImport, applyImport, importKey, saveProduct } from './catalog'
import { INVALID, isDate, isNewId, MISSING, recordError, REPEATED, type Context, type Handler } from './operationContext'
import {
  isCoordinator,
  managesArea,
  need,
  needCoordinator,
  needPostApproval,
  needRequestAdvance,
  needRequestComment,
} from './permissions'
import { addLog } from './sales'
import { marketingTeam, ownerOptions } from './users'

/** Requerimientos, Marketing, catálogo, proveedores y configuración. */

/** Exige uno de los roles antes de aplicar el cambio. */
const withRole =
  (role: string, run: Handler): Handler =>
  (context) =>
    need(role)(context.db, context.user) || run(context)

// ------------------------------------------------------------ Requerimientos

const newRequest: Handler = ({ db, user, op, get }) => {
  if (!get('title') || !get('type')) return 'Escribe el asunto y el tipo de requerimiento.'
  const from = isCoordinator(user) ? get('from') : user.department
  const owner = get('owner') || UNASSIGNED
  if (!isNewId(op.id, 'REQ') || !departments.includes(from) || !departments.includes(get('to'))) return INVALID
  if (!reqPriorities.includes(get('priority')) || !isDate(get('due')) || !ownerOptions(db).includes(owner))
    return INVALID
  if (db.requests.some((r) => r.id === op.id)) return REPEATED
  const request: Requirement = {
    id: op.id,
    title: get('title'),
    from,
    to: get('to'),
    type: get('type'),
    owner: owner === UNASSIGNED ? '' : owner,
    due: get('due'),
    requestedDue: get('due'),
    created: iso(),
    createdAt: stamp(),
    stage: 0,
    priority: get('priority'),
    description: get('description'),
    log: [],
    attachments: op.files ?? [],
  }
  addLog(request, `Solicitud registrada por ${from}.`)
  db.requests.unshift(request)
  return ''
}

const onRequest =
  (run: (request: Requirement, context: Context) => string): Handler =>
  (context) => {
    const request = context.db.requests.find((r) => r.id === context.op.id)
    return request ? run(request, context) : MISSING
  }

/** Permiso para el paso actual y que nadie lo haya completado mientras tanto. */
const stepError = (request: Requirement, { db, user, get }: Context) =>
  request.stage >= REQ_STAGE.delivered || String(request.stage) !== get('stage')
    ? 'El requerimiento ya cambió de etapa.'
    : needRequestAdvance(request.id)(db, user)

const advanceRequest = onRequest((r, context) => {
  const { db, user, get } = context
  const denied = stepError(r, context)
  if (denied) return denied
  // Solo la gerencia cambia al responsable.
  const owner = (managesArea(user, r.to) && get('owner')) || r.owner || UNASSIGNED
  const [due, comment] = [get('due'), get('comment')]
  if (!isDate(due) || !ownerOptions(db, r.owner).includes(owner)) return INVALID
  if (r.stage === REQ_STAGE.assignment && owner === UNASSIGNED) return 'Asigna un responsable antes de ejecutar.'
  if (due !== r.due && !comment) return 'Justifica el cambio de fecha comprometida.'

  r.requestedDue = r.requestedDue || r.due
  if (due !== r.due) addLog(r, `Deadline modificado: ${dateLabel(r.due)} → ${dateLabel(due)}`)
  r.owner = owner === UNASSIGNED ? '' : owner
  r.due = due
  r.stage++
  if (r.stage === REQ_STAGE.execution) r.startedAt = stamp()
  if (r.stage === REQ_STAGE.delivered) {
    r.closed = iso()
    r.closedAt = stamp()
  }
  addLog(r, `Avanzó a ${reqStages[r.stage]}${comment ? ` · ${comment}` : ''}`)
  return ''
})

const correctRequest = onRequest((r, context) => {
  const denied = stepError(r, context)
  if (denied) return denied
  if (r.stage !== REQ_STAGE.review) return INVALID
  r.stage = REQ_STAGE.execution
  r.corrections = (r.corrections ?? 0) + 1
  addLog(r, 'Corrección solicitada. Vuelve a ejecución.')
  return ''
})

const commentRequest = onRequest((r, { db, user, op, get }) => {
  const denied = needRequestComment(r.id)(db, user)
  if (denied) return denied
  const files = op.files ?? []
  if (!get('note') && !files.length) return 'Escribe un comentario o adjunta un archivo.'
  r.attachments = [...(r.attachments ?? []), ...files]
  addLog(r, get('note') || 'Archivo adjuntado.')
  return ''
})

// ----------------------------------------------------------------- Marketing

const newPost = withRole(ROLE.marketing, ({ db, op, get }) => {
  if (!get('title') || !get('format')) return 'Escribe el título y el formato de la publicación.'
  if (!isNewId(op.id, 'POST') || !postNetworks.includes(get('network')) || !isDate(get('date'))) return INVALID
  if (!marketingTeam(db).includes(get('owner'))) return 'Selecciona un responsable de Marketing.'
  if (db.posts.some((p) => p.id === op.id)) return REPEATED
  db.posts.unshift({
    id: op.id,
    title: get('title'),
    network: get('network'),
    date: get('date'),
    owner: get('owner'),
    state: 0,
    format: get('format'),
    copy: get('copy'),
    reqId: null,
  })
  return ''
})

/** La segunda aprobación genera el requerimiento de producción. */
const approvePost: Handler = ({ db, user, op, get }) => {
  const post = db.posts.find((p) => p.id === op.id)
  if (!post) return MISSING
  if (post.state >= 2 || String(post.state) !== get('state')) return 'Esta aprobación ya fue registrada.'
  const denied = needPostApproval(post.id)(db, user)
  if (denied) return denied
  post.state++
  if (post.state < 2 || post.reqId) return ''
  const request: Requirement = {
    id: uid('REQ'),
    title: post.title,
    from: 'Marketing',
    to: 'Marketing',
    type: 'Cronopost',
    owner: post.owner,
    due: post.date,
    created: iso(),
    stage: REQ_STAGE.assignment,
    priority: 'Normal',
    description: post.copy,
    log: [],
  }
  addLog(request, 'Generado desde Cronopost aprobado por Marketing y Coordinación General.')
  db.requests.unshift(request)
  post.reqId = request.id
  return ''
}

const publishPost = withRole(ROLE.marketing, ({ db, op }) => {
  const post = db.posts.find((p) => p.id === op.id)
  if (!post) return MISSING
  const request = db.requests.find((r) => r.id === post.reqId)
  if (post.state !== 2 || request?.stage !== REQ_STAGE.delivered)
    return 'La publicación requiere la entrega del requerimiento de producción.'
  post.state = 3
  return ''
})

const saveCampaign = withRole(ROLE.marketing, (context) => {
  const { db, op, get, amount } = context
  const problem = recordError(context, db.campaigns.some((c) => c.id === op.id), 'CAM')
  if (problem) return problem
  const next: Campaign = {
    id: op.id,
    name: get('name'),
    platform: get('platform'),
    spend: amount('spend'),
    leads: Number(get('leads')),
    sales: amount('sales'),
  }
  if (!next.name) return 'Escribe el nombre de la campaña.'
  if (!campaignPlatforms.includes(next.platform) || !(next.spend >= 0) || !(next.sales >= 0)) return INVALID
  if (!Number.isInteger(next.leads) || next.leads < 0) return INVALID
  if (get('create')) db.campaigns.push(next)
  else db.campaigns = db.campaigns.map((c) => (c.id === op.id ? next : c))
  return ''
})

// ------------------------------------------------------ Catálogo y proveedores

const saveCatalogProduct = withRole(ROLE.purchases, (context) => {
  const { db, op, get, amount } = context
  const old = db.products.find((p) => p.id === op.id)
  const problem = recordError(context, !!old, 'PR')
  if (problem) return problem
  const next: Product = {
    id: op.id,
    sku: get('sku'),
    name: get('name'),
    cat: get('cat'),
    supplier: get('supplier'),
    cost: amount('cost'),
    price: amount('price'),
    shipping: amount('shipping'),
    stock: Number(get('stock')),
    last: iso(),
    history: [],
  }
  if (!next.sku || !next.name) return 'Escribe el SKU y el nombre del producto.'
  if (!db.suppliers.some((s) => s.name === next.supplier)) return 'Selecciona un proveedor registrado.'
  if ([next.cost, next.price, next.shipping, next.stock].some((n) => !Number.isFinite(n) || n < 0)) return INVALID
  const repeated = db.products.some(
    (p) =>
      p.id !== op.id &&
      normalize(p.sku) === normalize(next.sku) &&
      normalize(p.supplier) === normalize(next.supplier),
  )
  if (repeated) return 'Ya existe ese SKU para este proveedor.'
  saveProduct(db, next, old)
  return ''
})

const importCatalog = withRole(ROLE.purchases, ({ db, op, get }) => {
  const picked = new Set(op.picked)
  if (!op.text || !picked.size) return 'Selecciona al menos una fila válida.'
  const items = analyzeImport(op.text, get('supplier'), db).items.filter((item) => picked.has(importKey(item)))
  if (items.length !== picked.size)
    return 'El catálogo cambió desde que analizaste la lista. Vuelve a pulsar «Analizar cambios» y revisa el resultado.'
  applyImport(db, items, get('source') || 'Lista pegada')
  return ''
})

const saveSupplier = withRole(ROLE.purchases, (context) => {
  const { db, op, get } = context
  const old = db.suppliers.find((s) => s.id === op.id)
  const problem = recordError(context, !!old, 'PV')
  if (problem) return problem
  const name = get('name')
  if (!name) return 'Escribe el nombre del proveedor.'
  if (get('email') && !isEmail(get('email'))) return 'Ingresa un correo electrónico válido.'
  if (db.suppliers.some((s) => s.id !== op.id && normalize(s.name) === normalize(name)))
    return 'Ya existe este proveedor.'
  const next = { id: op.id, name, contact: get('contact'), email: get('email'), phone: get('phone'), terms: get('terms') }
  if (!old) {
    db.suppliers.push(next)
    return ''
  }
  db.suppliers = db.suppliers.map((s) => (s.id === op.id ? next : s))
  for (const p of db.products) if (p.supplier === old.name) p.supplier = name
  return ''
})

const requestSupplierUpdate = withRole(ROLE.purchases, ({ db, op, get }) => {
  const products = db.products.filter((p) => p.supplier === get('supplier'))
  if (!products.length) return 'El proveedor no tiene productos asociados.'
  if (!isNewId(op.id, 'SOL') || !isDate(get('due'))) return INVALID
  if (db.providerRequests.some((r) => r.id === op.id)) return REPEATED
  db.providerRequests.unshift({
    id: op.id,
    supplier: get('supplier'),
    due: get('due'),
    created: iso(),
    message: get('message'),
    count: products.length,
    skus: unique(products.map((p) => p.sku)),
    status: 'Preparada',
  })
  return ''
})

const markSupplierUpdateSent = withRole(ROLE.purchases, ({ db, op }) => {
  const request = db.providerRequests.find((r) => r.id === op.id)
  if (!request) return MISSING
  request.status = 'Enviado manualmente'
  return ''
})

const readAlert = withRole(ROLE.purchases, ({ db, op }) => {
  const alert = db.alerts.find((a) => a.id === op.id)
  if (!alert) return MISSING
  alert.read = true
  return ''
})

/** Solo las que la persona tenía en pantalla: una alerta que llegó después sigue pendiente. */
const readAlerts = withRole(ROLE.purchases, ({ db, op }) => {
  const seen = new Set(op.picked)
  for (const alert of db.alerts) if (seen.has(alert.id)) alert.read = true
  return ''
})

const saveSettings: Handler = ({ db, user, get }) => {
  const denied = needCoordinator(db, user)
  if (denied) return denied
  const next = { days: Number(get('days')), threshold: Number(get('threshold')), margin: Number(get('margin')) }
  if (!Number.isInteger(next.days) || next.days < 1 || !(next.threshold >= 0)) return INVALID
  if (!(next.margin >= 0) || next.margin > 100 || !Number.isFinite(next.threshold)) return INVALID
  db.settings = next
  return ''
}

export const areaHandlers = {
  'request-new': newRequest,
  'request-advance': advanceRequest,
  'request-correct': correctRequest,
  'request-comment': commentRequest,
  'post-new': newPost,
  'post-approve': approvePost,
  'post-publish': publishPost,
  'campaign-save': saveCampaign,
  'product-save': saveCatalogProduct,
  'product-import': importCatalog,
  'supplier-save': saveSupplier,
  'supplier-request': requestSupplierUpdate,
  'supplier-request-sent': markSupplierUpdateSent,
  'alert-read': readAlert,
  'alert-read-all': readAlerts,
  'settings-save': saveSettings,
} satisfies Record<string, Handler>
