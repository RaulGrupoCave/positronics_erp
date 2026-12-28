import { useRef, useState } from 'react'
import { Button, Panel, PanelSection } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { ROLE } from '../data/users'
import { need } from '../services/permissions'
import { providerCsv } from '../services/catalog'
import type { ProviderRequest } from '../types'
import { dateLabel } from '../utils/dates'
import { download } from '../utils/files'

const buildMessage = (r: ProviderRequest) =>
  `Hola, ${r.supplier}.\n\n${r.message}\nFecha requerida: ${dateLabel(r.due)}.\n\nGracias,\nCompras | POSI ERP`

function PackageContent({ request }: { request: ProviderRequest }) {
  const { db, save, notify, closeOverlay } = useErp()
  const [message, setMessage] = useState(() => buildMessage(request))
  const messageRef = useRef<HTMLTextAreaElement>(null)
  const email = db.suppliers.find((s) => s.name === request.supplier)?.email

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message)
      notify('Mensaje copiado.')
    } catch {
      messageRef.current?.select()
      notify('Selecciona y copia el mensaje.')
    }
  }

  const markAsSent = () => {
    save(need(ROLE.purchases), (draft) => {
      const saved = draft.providerRequests.find((r) => r.id === request.id)
      if (saved) saved.status = 'Enviado manualmente'
    }, 'Envío manual registrado.')
    closeOverlay()
  }

  return (
    <Panel title="Solicitud preparada" subtitle={`${request.id} · ${request.supplier}`}>
      <p className="callout neutral">
        Se generó el CSV y el borrador del mensaje. La solicitud queda preparada; el envío externo no está conectado
        en esta versión.
      </p>
      <PanelSection title="Mensaje">
        <textarea
          ref={messageRef}
          className="message-box"
          aria-label="Mensaje al proveedor"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <div className="actions gap">
          <Button icon="copy" onClick={copyMessage}>
            Copiar mensaje
          </Button>
          {email && (
            <a
              className="btn"
              href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent('Actualización de catálogo Posi')}&body=${encodeURIComponent(message)}`}
            >
              Abrir correo
            </a>
          )}
          <Button
            icon="download"
            onClick={() => download('catalogo-proveedor.csv', providerCsv(db.products, request.supplier))}
          >
            Descargar lista
          </Button>
        </div>
        <p className="smallnote">
          Adjunta el CSV descargado antes de enviar el correo o WhatsApp. Puedes marcar el envío manualmente después.
        </p>
        <div className="actions gap">
          <Button variant="primary" icon="check" onClick={markAsSent}>
            Registrar envío manual
          </Button>
        </div>
      </PanelSection>
    </Panel>
  )
}

export function ProviderPackagePanel({ id }: { id: string }) {
  const { db } = useErp()
  const request = db.providerRequests.find((r) => r.id === id)
  return request ? <PackageContent request={request} /> : null
}
