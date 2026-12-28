import { Card, DataTable, Flag, PageTitle, type FlagColor } from '../components/ui'

interface Integration {
  service: string
  purpose: string
  status: string
  color: FlagColor
}

const pending = { status: 'Pendiente de conexión', color: 'yellow' } as const

const integrations: Integration[] = [
  { service: 'WhatsApp Business', purpose: 'Notificaciones y documentos', ...pending },
  {
    service: 'Correo electrónico',
    purpose: 'Documentos y solicitudes a proveedor',
    status: 'Borrador manual',
    color: 'blue',
  },
  { service: 'Ecuafact / SRI', purpose: 'Emisión electrónica y documentos correctivos', ...pending },
  { service: 'Kushki', purpose: 'Enlaces, pagos y reembolsos', ...pending },
  { service: 'Ecommerce', purpose: 'Ingreso de compras digitales y catálogo', ...pending },
  { service: 'Couriers', purpose: 'Guías y seguimiento', ...pending },
  {
    service: 'IA asistente de catálogo',
    purpose: 'Interpretar archivos y anomalías',
    status: 'Reglas locales en demo',
    color: 'blue',
  },
]

export function IntegrationsPage() {
  return (
    <>
      <PageTitle
        title="Integraciones y automatización"
        subtitle="Conexiones previstas para operar el ERP con servicios externos"
      />
      <Card title="Servicios de integración">
        <DataTable
          heads={['Servicio', 'Función', 'Estado']}
          rows={integrations.map((i) => ({
            key: i.service,
            cells: [i.service, i.purpose, <Flag color={i.color}>{i.status}</Flag>],
          }))}
        />
      </Card>
    </>
  )
}
