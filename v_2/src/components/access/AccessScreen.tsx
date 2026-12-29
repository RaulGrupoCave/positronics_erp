import { useState, type ReactNode, type SubmitEvent } from 'react'
import type { AccessStep } from '../../context/SessionContext'
import { createFirstAccount, login, type ApiResult, type SessionInfo } from '../../services/api'
import { isNationalId, PASSWORD_MIN, passwordError } from '../../utils/credentials'
import { formValues } from '../../utils/forms'
import { isEmail } from '../../utils/format'
import { Button, Field, LinkButton } from '../ui'
import { PasswordForm } from './PasswordForm'

interface AccessScreenProps {
  step: AccessStep
  info: SessionInfo | null
  refresh: () => Promise<void>
  signOut: () => Promise<void>
}

function Frame({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  return (
    <main className="access">
      <section className="access-card" aria-labelledby="access-title">
        <p className="access-brand">POSI ERP</p>
        <h1 id="access-title">{title}</h1>
        <p className="access-sub">{subtitle}</p>
        {children}
      </section>
    </main>
  )
}

/** Envía un formulario al servidor y muestra el motivo si lo rechaza. */
function useSubmit(refresh: () => Promise<void>) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (problem: string, send: () => Promise<ApiResult<unknown>>) => {
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    const result = await send()
    if (result.ok) await refresh()
    else setError(result.error)
    setBusy(false)
  }
  return { error, busy, submit }
}

function LoginForm({ refresh }: { refresh: () => Promise<void> }) {
  const { error, busy, submit } = useSubmit(refresh)
  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { nationalId, password } = formValues(e.currentTarget)
    void submit('', () => login(nationalId.trim(), password))
  }
  return (
    <form onSubmit={onSubmit}>
      <div className="access-fields">
        <Field
          label="Número de cédula"
          name="nationalId"
          required
          inputMode="numeric"
          maxLength={10}
          autoComplete="username"
          autoFocus
        />
        <Field label="Contraseña" name="password" type="password" required autoComplete="current-password" />
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="actions gap">
        <Button variant="primary" type="submit" disabled={busy}>
          {busy ? 'Ingresando…' : 'Ingresar'}
        </Button>
      </div>
      <p className="smallnote gap">
        Si olvidaste tu contraseña, pide a Coordinación General que te asigne una temporal.
      </p>
    </form>
  )
}

function SetupForm({ ready, refresh }: { ready: boolean; refresh: () => Promise<void> }) {
  const { error, busy, submit } = useSubmit(refresh)
  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const nationalId = values.nationalId.trim()
    const problem = !isNationalId(nationalId)
      ? 'Ingresa un número de cédula válido, de 10 dígitos.'
      : !isEmail(values.email.trim())
        ? 'Ingresa un correo electrónico válido.'
        : values.password !== values.repeat
          ? 'Las dos contraseñas no coinciden.'
          : passwordError(values.password, nationalId)
    void submit(problem, () =>
      createFirstAccount({
        code: values.code,
        nationalId,
        name: values.name,
        email: values.email.trim(),
        password: values.password,
      }),
    )
  }
  if (!ready)
    return (
      <>
        <p className="callout">
          Falta el código de activación. Raul debe guardarlo en Netlify como la variable <strong>SETUP_CODE</strong> y
          volver a publicar. Sin ese código nadie puede crear la primera cuenta.
        </p>
        <div className="actions gap">
          <Button onClick={() => void refresh()}>Volver a comprobar</Button>
        </div>
      </>
    )
  return (
    <form onSubmit={onSubmit}>
      <p className="callout neutral">
        Esta pantalla aparece una sola vez. La cuenta que crees tendrá el rol Coordinación General, con permiso para
        todo, y desde ella se crean las demás.
      </p>
      <div className="access-fields gap">
        <Field label="Número de cédula" name="nationalId" required inputMode="numeric" maxLength={10} autoComplete="username" />
        <Field label="Nombre completo" name="name" required maxLength={80} autoComplete="name" />
        <Field label="Correo" name="email" type="email" required maxLength={120} autoComplete="email" />
        <Field
          label={`Contraseña (mínimo ${PASSWORD_MIN} caracteres)`}
          name="password"
          type="password"
          required
          minLength={PASSWORD_MIN}
          autoComplete="new-password"
        />
        <Field label="Repite la contraseña" name="repeat" type="password" required autoComplete="new-password" />
        <Field label="Código de activación (te lo entrega Raul)" name="code" type="password" required autoComplete="off" />
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="actions gap">
        <Button variant="primary" type="submit" disabled={busy}>
          {busy ? 'Creando…' : 'Crear la primera cuenta'}
        </Button>
      </div>
    </form>
  )
}

export function AccessScreen({ step, info, refresh, signOut }: AccessScreenProps) {
  switch (step) {
    case 'loading':
      return <Frame title="Cargando…" subtitle="Comprobando tu sesión." />
    case 'offline':
      return (
        <Frame title="Sin conexión con el servidor" subtitle="No se pudo comprobar tu sesión.">
          <p className="callout">Revisa tu conexión a internet. Si el problema continúa, avisa a Raul.</p>
          <div className="actions gap">
            <Button variant="primary" onClick={() => void refresh()}>
              Reintentar
            </Button>
          </div>
        </Frame>
      )
    case 'setup':
      return (
        <Frame title="Crear la primera cuenta" subtitle="La plataforma todavía no tiene usuarios.">
          <SetupForm ready={Boolean(info?.setupReady)} refresh={refresh} />
        </Frame>
      )
    case 'password':
      return (
        <Frame
          title="Cambia tu contraseña"
          subtitle="Entraste con una contraseña temporal. Elige una que solo tú conozcas para continuar."
        >
          <PasswordForm
            nationalId={info?.user?.nationalId ?? ''}
            currentLabel="Contraseña temporal"
            onDone={() => void refresh()}
          />
          <p className="smallnote gap">
            <LinkButton onClick={() => void signOut()}>Cerrar sesión</LinkButton>
          </p>
        </Frame>
      )
    case 'login':
      return (
        <Frame title="Ingresar" subtitle="Usa tu número de cédula y tu contraseña.">
          <LoginForm refresh={refresh} />
        </Frame>
      )
  }
}
