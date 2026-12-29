import { departments, UNASSIGNED } from '../data/constants'
import { ROLE, roleAreas, userRoles } from '../data/users'
import type { Database, User } from '../types'
import { isNationalId } from '../utils/credentials'
import { isEmail, normalize, unique } from '../utils/format'
import { seesOnlyOwnSales } from './permissions'
import { isOpen } from './requirements'
import { isActive } from './sales'

/** Áreas cuyos formularios necesitan elegir a alguien: no pueden quedarse sin usuarios activos. */
const STAFFED_AREAS = ['Comercial', 'Marketing']
/** Textos que las listas y los filtros usan con otro significado. */
const RESERVED_NAMES = [UNASSIGNED, 'Todos'].map(normalize)

const activeNames = (db: Database, department?: string) =>
  db.users.filter((u) => u.active && (!department || u.department === department)).map((u) => u.name)

/** Añade el responsable actual si ya no está en la lista, para no cambiarlo sin querer al guardar. */
const withCurrent = (names: string[], current?: string) => unique(current ? [...names, current] : names)

export const salesReps = (db: Database, current?: string) => withCurrent(activeNames(db, 'Comercial'), current)
/** Asesores a cuyo nombre puede registrar ventas: quien solo ve las suyas, únicamente el propio. */
export const assignableReps = (db: Database, user: User, current?: string) =>
  seesOnlyOwnSales(user) ? [user.name] : salesReps(db, current)
export const marketingTeam = (db: Database) => activeNames(db, 'Marketing')
export const ownerOptions = (db: Database, current?: string) =>
  withCurrent([UNASSIGNED, ...activeNames(db)], current)

/** Usuarios activos y los inactivos que todavía tienen requerimientos en el historial. */
export const visibleTeam = (db: Database) =>
  db.users.filter((u) => u.active || db.requests.some((r) => r.owner === u.name))

/** Usuario elegido; si ya no está activo, Coordinación General. */
export const currentUser = (db: Database, id: string): User =>
  db.users.find((u) => u.active && u.id === id) ??
  db.users.find((u) => u.active && u.role === ROLE.coordinator) ??
  db.users[0]

/** Trabajo abierto a nombre del usuario. */
export const openWork = (db: Database, name: string) => ({
  sales: db.sales.filter((s) => s.owner === name && isActive(s)).length,
  requests: db.requests.filter((r) => r.owner === name && isOpen(r)).length,
})

/** Motivo por el que no se puede guardar la ficha; vacío si es válida. */
export function userError(users: User[], user: User): string {
  const others = users.filter((u) => u.id !== user.id)
  const name = normalize(user.name)
  if (!isNationalId(user.nationalId)) return 'Ingresa un número de cédula válido, de 10 dígitos.'
  if (others.some((u) => u.nationalId === user.nationalId)) return 'Ya existe un usuario con esta cédula.'
  if (!name) return 'Ingresa el nombre del usuario.'
  if (RESERVED_NAMES.includes(name)) return 'Ese nombre está reservado por el sistema. Usa otro.'
  if (others.some((u) => normalize(u.name) === name)) return 'Ya existe un usuario con este nombre.'
  if (!isEmail(user.email)) return 'Ingresa un correo electrónico válido.'
  if (others.some((u) => u.email.toLowerCase() === user.email.toLowerCase()))
    return 'Ya existe un usuario con este correo.'
  if (!departments.includes(user.department) || !userRoles.includes(user.role)) return 'Selecciona el área y el rol.'
  if (user.role === ROLE.manager && user.department === roleAreas[ROLE.coordinator])
    return 'Un gerente dirige un área concreta. Para todas, usa el rol Coordinación General.'
  if (user.role !== ROLE.manager && user.department !== roleAreas[user.role])
    return `El rol ${user.role} corresponde al área ${roleAreas[user.role]}.`

  const before = users.find((u) => u.id === user.id)
  const leaves = before?.active && (!user.active || user.department !== before.department)
  if (
    leaves &&
    STAFFED_AREAS.includes(before.department) &&
    !others.some((u) => u.active && u.department === before.department)
  )
    return `Debe quedar al menos un usuario activo en ${before.department}.`
  if (![...others, user].some((u) => u.active && u.role === ROLE.coordinator))
    return 'Debe quedar al menos un usuario activo con el rol Coordinación General.'
  return ''
}

/**
 * Crea o actualiza la ficha. Si cambia el nombre, lo actualiza donde figura como responsable;
 * el historial y las copias de documentos conservan el nombre anterior.
 */
export function saveUser(db: Database, user: User) {
  const index = db.users.findIndex((u) => u.id === user.id)
  if (index < 0) {
    db.users.push(user)
    return
  }
  const oldName = db.users[index].name
  db.users[index] = user
  if (oldName === user.name) return
  for (const item of [...db.sales, ...db.customers, ...db.requests, ...db.posts])
    if (item.owner === oldName) item.owner = user.name
}
