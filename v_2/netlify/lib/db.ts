import process from 'node:process'
import postgres from 'postgres'

/**
 * Conexión a la base de datos. La dirección la entrega Netlify al servidor en la variable
 * NETLIFY_DB_URL; nunca se escribe en el código ni llega al navegador.
 */
let client: postgres.Sql | undefined

export function db(): postgres.Sql {
  const url = process.env.NETLIFY_DB_URL
  if (!url) throw new Error('La base de datos no está configurada.')
  // Pocas conexiones por función: cada una se abre y se cierra con la petición.
  client ??= postgres(url, { max: 2, idle_timeout: 5 })
  return client
}
