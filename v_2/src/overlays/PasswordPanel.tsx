import { PasswordForm } from '../components/access/PasswordForm'
import { Panel } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { useSession } from '../context/SessionContext'

export function PasswordPanel() {
  const { notify, closeOverlay } = useErp()
  const { account } = useSession()
  return (
    <Panel title="Cambiar contraseña" subtitle="Se cerrarán tus sesiones abiertas en otros equipos.">
      <PasswordForm
        nationalId={account?.nationalId ?? ''}
        currentLabel="Contraseña actual"
        onDone={() => {
          closeOverlay()
          notify('Contraseña cambiada.')
        }}
      />
    </Panel>
  )
}
