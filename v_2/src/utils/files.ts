import type { Attachment, SaleDoc } from '../types'

export const MAX_FILE_SIZE = 750000

export function download(name: string, text: string, type = 'text/csv;charset=utf-8') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export const readAttachments = (files: File[]): Promise<Attachment[]> =>
  Promise.all(files.map(async (file) => ({ name: file.name, data: await readFile(file) })))

export const tooLarge = (files: File[]) => files.some((f) => f.size > MAX_FILE_SIZE)

/** El servidor no admite envíos mayores. */
const MAX_TOTAL_SIZE = 3_500_000

/** Motivo por el que no se pueden adjuntar los archivos a una venta; vacío si son válidos. */
export function filesError(files: File[]): string {
  if (tooLarge(files)) return 'Cada adjunto debe pesar menos de 750 KB.'
  if (files.some((f) => !f.size)) return 'Uno de los archivos está vacío.'
  if (files.some((f) => !/\.(pdf|jpe?g|png|xml)$/i.test(f.name))) return 'Adjunta archivos PDF, JPG, PNG o XML.'
  return files.reduce((total, f) => total + f.size, 0) > MAX_TOTAL_SIZE
    ? 'Los adjuntos juntos deben pesar menos de 3,5 MB. Envíalos en varias partes.'
    : ''
}

/** Dirección para descargar un adjunto; vacía si el documento no tiene archivo. */
export const docHref = (doc: SaleDoc) => doc.data ?? (doc.file ? `/api/file?id=${encodeURIComponent(doc.file)}` : '')
