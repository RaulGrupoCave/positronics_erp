/** Reglas de cédula y contraseña. Las usan las pantallas y también el servidor. */

const PROVINCES = 24
const FOREIGN_REGISTRY = 30
/** Hay cédulas emitidas con tercer dígito 6 (Gob.EC, incidencia 597); también cumplen el dígito verificador. */
const MAX_THIRD_DIGIT = 6
export const PASSWORD_MIN = 10
export const PASSWORD_MAX = 128

/** Cédula ecuatoriana: 10 dígitos, provincia válida y dígito verificador correcto. */
export function isNationalId(value: string): boolean {
  if (!/^\d{10}$/.test(value)) return false
  const digits = [...value].map(Number)
  const province = digits[0] * 10 + digits[1]
  if (province < 1 || (province > PROVINCES && province !== FOREIGN_REGISTRY)) return false
  if (digits[2] > MAX_THIRD_DIGIT) return false
  const total = digits.slice(0, 9).reduce((acc, digit, i) => {
    const doubled = i % 2 === 0 ? digit * 2 : digit
    return acc + (doubled > 9 ? doubled - 9 : doubled)
  }, 0)
  return (10 - (total % 10)) % 10 === digits[9]
}

/** Motivo por el que la contraseña no sirve; vacío si es válida. */
export function passwordError(password: string, nationalId: string): string {
  if (password.length < PASSWORD_MIN) return `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`
  if (password.length > PASSWORD_MAX) return `La contraseña no puede superar los ${PASSWORD_MAX} caracteres.`
  if (nationalId && password.includes(nationalId)) return 'La contraseña no puede contener tu número de cédula.'
  if (new Set(password).size < 4) return 'La contraseña es demasiado simple. Usa caracteres más variados.'
  return ''
}
