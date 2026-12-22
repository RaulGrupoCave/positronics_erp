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
