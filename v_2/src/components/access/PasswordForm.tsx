import { useState, type SubmitEvent } from 'react'
import { changePassword } from '../../services/api'
import { PASSWORD_MIN, passwordError } from '../../utils/credentials'
import { formValues } from '../../utils/forms'
import { Button, Field } from '../ui'

interface PasswordFormProps {
  nationalId: string
  /** Texto del campo de la contraseña que se reemplaza. */
  currentLabel: string
  onDone: () => void
}

/** La persona cambia su propia contraseña. El servidor vuelve a comprobar todas las reglas. */
export function PasswordForm({ nationalId, currentLabel, onDone }: PasswordFormProps) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { current, next, repeat } = formValues(e.currentTarget)
    const problem =
      next !== repeat ? 'Las dos contraseñas nuevas no coinciden.' : passwordError(next, nationalId)
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    const result = await changePassword(current, next)
    setBusy(false)
    if (result.ok) onDone()
    else setError(result.error)
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="access-fields">
        <Field label={currentLabel} name="current" type="password" required autoComplete="current-password" />
        <Field
          label={`Contraseña nueva (mínimo ${PASSWORD_MIN} caracteres)`}
          name="next"
          type="password"
          required
          minLength={PASSWORD_MIN}
          autoComplete="new-password"
        />
        <Field label="Repite la contraseña nueva" name="repeat" type="password" required autoComplete="new-password" />
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="actions gap">
        <Button variant="primary" type="submit" disabled={busy}>
          {busy ? 'Guardando…' : 'Cambiar contraseña'}
        </Button>
      </div>
    </form>
  )
}
