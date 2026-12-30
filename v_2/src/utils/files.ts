import type { Attachment } from '../types'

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

/** Tipos que admite el expediente de una venta. */
export const SALE_FILES = ['pdf', 'jpg', 'jpeg', 'png', 'xml']
/** Tipos que admite un requerimiento: también diseños y documentos de trabajo. */
const WORK_FILES = [...SALE_FILES, ...'gif webp svg txt csv doc docx xls xlsx ppt pptx zip ai psd mp4'.split(' ')]

export const isFileAllowed = (name: string, types = WORK_FILES) =>
  name.includes('.') && types.includes(name.split('.').at(-1)?.toLowerCase() ?? '')

/** Motivo por el que no se pueden adjuntar los archivos; vacío si son válidos. */
export function filesError(files: File[], types = WORK_FILES): string {
  if (tooLarge(files)) return 'Cada adjunto debe pesar menos de 750 KB.'
  if (files.some((f) => !f.size)) return 'Uno de los archivos está vacío.'
  if (files.some((f) => !isFileAllowed(f.name, types)))
    return `Tipo de archivo no admitido. Usa: ${types.join(', ')}.`
  return files.reduce((total, f) => total + f.size, 0) > MAX_TOTAL_SIZE
    ? 'Los adjuntos juntos deben pesar menos de 3,5 MB. Envíalos en varias partes.'
    : ''
}

/** Dirección para descargar un adjunto; vacía si el documento no tiene archivo. */
export const docHref = (doc: { data?: string; file?: string }) => doc.data ?? (doc.file ? `/api/file?id=${encodeURIComponent(doc.file)}` : '')
