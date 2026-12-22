import { Card, DataTable, PageTitle } from '../components/ui'

const roles = [
  ['Coordinación General', 'Dashboard integral, todo el sistema y aprobaciones estratégicas.'],
  ['Gerente', 'Equipo, indicadores, aprobaciones y procesos de su área.'],
  ['Comercial', 'CRM, prospectos, cotizador, órdenes y postventa.'],
  ['Marketing', 'Cronopost, campañas, producción y requerimientos.'],
  ['Compras', 'Costos, proveedores, catálogo y abastecimiento.'],
  ['Bodega', 'Despacho, cantidades, guías, recepción y seguimiento.'],
  ['Financiero', 'Facturas, cobros, pagos, rentabilidad.'],
  ['Tecnología', 'Requerimientos, desarrollo, ecommerce e integraciones.'],
  ['Proveedor · futuro', 'Únicamente sus propios productos, costos y pedidos.'],
]

export function RolesPage() {
  return (
    <>
      <PageTitle
        title="Usuarios y permisos"
        subtitle="Arquitectura propuesta de accesos · no aplica autenticación multiusuario en la demo"
      />
      <Card title="Matriz funcional">
        <DataTable
          heads={['Rol', 'Permisos principales']}
          rows={roles.map((cells) => ({ key: cells[0], cells }))}
        />
      </Card>
    </>
  )
}
