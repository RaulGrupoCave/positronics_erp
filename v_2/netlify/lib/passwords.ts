import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

/**
 * Cifrado de contraseñas con scrypt (incluido en Node.js). Se guarda solo el resultado:
 * a partir de él no se puede recuperar la contraseña.
 */
const COST = 32768
const BLOCK = 8
const KEY_BYTES = 64
const SALT_BYTES = 16
const MAX_MEMORY = 96 * 1024 * 1024

function derive(password: string, salt: Buffer, cost: number, block: number, size: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, size, { N: cost, r: block, p: 1, maxmem: MAX_MEMORY }, (error, key) =>
      error ? reject(error) : resolve(key),
    )
  })
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES)
  const key = await derive(password, salt, COST, BLOCK, KEY_BYTES)
  return ['scrypt', COST, BLOCK, salt.toString('base64url'), key.toString('base64url')].join('$')
}

/** Resultado con el que comparar cuando la cédula no existe: así la respuesta tarda lo mismo. */
let decoy: Promise<string> | undefined

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  decoy ??= hashPassword(randomBytes(SALT_BYTES).toString('hex'))
  const [scheme, cost, block, salt, key] = (stored ?? (await decoy)).split('$')
  if (scheme !== 'scrypt' || !salt || !key) return false
  const expected = Buffer.from(key, 'base64url')
  const actual = await derive(password, Buffer.from(salt, 'base64url'), Number(cost), Number(block), expected.length)
  return timingSafeEqual(actual, expected) && stored !== null
}

/** Compara dos textos sin revelar, por el tiempo de respuesta, cuánto se parecen. */
export function sameSecret(a: string, b: string): boolean {
  const digest = (value: string) => createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(a), digest(b))
}

export const newToken = () => randomBytes(32).toString('base64url')
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('base64url')
