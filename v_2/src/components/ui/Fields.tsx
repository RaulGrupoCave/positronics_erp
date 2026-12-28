import type { ComponentProps } from 'react'

interface FieldProps extends ComponentProps<'input'> {
  label: string
}

export function Field({ label, ...input }: FieldProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...input} />
    </label>
  )
}

interface SelectFieldProps extends ComponentProps<'select'> {
  label: string
  options: string[]
}

export function SelectField({ label, options, ...select }: SelectFieldProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <select {...select}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}

interface TextAreaFieldProps extends ComponentProps<'textarea'> {
  label: string
}

export function TextAreaField({ label, ...textarea }: TextAreaFieldProps) {
  return (
    <label className="field wide">
      <span>{label}</span>
      <textarea {...textarea} />
    </label>
  )
}

interface FileFieldProps {
  label: string
  name: string
  accept?: string
  multiple?: boolean
}

export function FileField({ label, name, accept, multiple = true }: FileFieldProps) {
  return (
    <label className="field wide">
      <span>{label}</span>
      <input type="file" name={name} accept={accept} multiple={multiple} />
    </label>
  )
}
