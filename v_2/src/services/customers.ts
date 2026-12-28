import { COMPANY, ID_TYPE, idTypes } from '../data/constants'
import type { Address, Customer, CustomerPrefill, Database } from '../types'
import { stamp } from '../utils/dates'
import { uid } from '../utils/format'

const requiredAddress = ['country', 'province', 'city', 'street'] as const

const isAddressComplete = (address?: Address) => requiredAddress.every((key) => address?.[key]?.trim())

export const addressText = (a?: Address) =>
  a ? [a.street, a.city, a.province, a.country, a.postal, a.reference].filter(Boolean).join(', ') : ''

export const taxIdLabel = (c: Customer) => `${idTypes[c.idType] ?? 'Identificación'} ${c.taxId}`

export const cleanTaxId = (value: string) => value.trim().replace(/\s+/g, ' ').toUpperCase()

/** Primer dato que falta o no es válido en la ficha; vacío si está completa. */
export function customerError(c: Customer): string {
  if (!idTypes[c.idType]) return 'Selecciona el tipo de identificación.'
  if (!c.name?.trim()) return 'Ingresa los nombres y apellidos o razón social.'
  if (!c.taxId?.trim()) return 'Ingresa el número de identificación.'
  if (c.idType === ID_TYPE.ruc && !/^\d{13}$/.test(c.taxId)) return 'El RUC debe contener 13 dígitos.'
  if (c.idType === ID_TYPE.cedula && !/^\d{10}$/.test(c.taxId)) return 'La cédula debe contener 10 dígitos.'
  if (
    (c.idType === ID_TYPE.passport || c.idType === ID_TYPE.foreign) &&
    !/^[\p{L}\p{N} .-]{2,20}$/u.test(c.taxId)
  )
    return 'Ingresa una identificación válida (2–20 caracteres).'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email ?? '')) return 'Ingresa un correo electrónico válido.'
  if (!/^\+?[\d ()-]{7,25}$/.test(c.phone ?? '') || c.phone.replace(/\D/g, '').length < 7)
    return 'Ingresa un teléfono válido.'
  if (!c.kind || !c.owner) return 'Selecciona el tipo de cliente y el asesor.'
  if (!isAddressComplete(c.billing)) return 'Completa todos los datos obligatorios de facturación.'
  if (!c.sameAddress && !isAddressComplete(c.shipping))
    return 'Completa todos los datos obligatorios de entrega.'
  if (c.kind === COMPANY && !c.contact?.trim()) return 'Ingresa el contacto responsable de la empresa.'
  return ''
}

export const completeCustomers = (db: Database) => db.customers.filter((c) => !customerError(c))

export const isDuplicate = (db: Database, customer: Customer) =>
  db.customers.some(
    (c) => c.id !== customer.id && c.idType === customer.idType && cleanTaxId(c.taxId) === customer.taxId,
  )

function addressFrom(values: Record<string, string>, prefix: string): Address {
  const get = (key: keyof Address) => (values[prefix + key] ?? '').trim()
  return {
    country: get('country'),
    province: get('province'),
    city: get('city'),
    street: get('street'),
    reference: get('reference'),
    postal: get('postal'),
  }
}

/** Construye la ficha con los datos del formulario; conserva lo que el formulario no muestra. */
export function customerFrom(values: Record<string, string>, old?: Customer): Customer {
  const get = (key: string) => (values[key] ?? '').trim()
  const billing = addressFrom(values, 'bill_')
  const sameAddress = !!values.sameAddress
  const now = stamp()
  return {
    ...old,
    id: old?.id ?? uid('CLI'),
    kind: get('kind'),
    idType: get('idType'),
    taxId: cleanTaxId(values.taxId ?? ''),
    name: get('name'),
    email: get('email'),
    phone: get('phone'),
    contact: get('contact'),
    tradeName: get('tradeName'),
    owner: get('owner'),
    billing,
    sameAddress,
    shipping: sameAddress ? { ...billing } : addressFrom(values, 'ship_'),
    created: old?.created ?? now,
    updated: now,
  }
}

/** Prellena una ficha nueva con la identificación escrita y el nombre usado en ventas antiguas. */
export function prefillFrom(db: Database, value: string, name?: string): CustomerPrefill {
  const taxId = cleanTaxId(value)
  const known = name ?? (taxId ? db.sales.find((s) => s.clientId === taxId)?.client : undefined)
  const prefill: CustomerPrefill = known ? { name: known } : {}
  if (!taxId) return prefill
  const digits = /^\d+$/.test(taxId)
  const idType =
    digits && taxId.length === 13 ? ID_TYPE.ruc : digits && taxId.length <= 10 ? ID_TYPE.cedula : ID_TYPE.passport
  return { ...prefill, taxId, idType }
}
