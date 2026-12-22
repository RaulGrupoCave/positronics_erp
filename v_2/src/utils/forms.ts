/** Valores de texto de un formulario, indexados por el atributo name. */
export function formValues(form: HTMLFormElement): Record<string, string> {
  const values: Record<string, string> = {}
  new FormData(form).forEach((value, key) => {
    if (typeof value === 'string') values[key] = value
  })
  return values
}

/** Archivos realmente seleccionados en un input file. */
export function formFiles(form: HTMLFormElement, name: string): File[] {
  return new FormData(form).getAll(name).filter((f): f is File => f instanceof File && f.name !== '')
}
