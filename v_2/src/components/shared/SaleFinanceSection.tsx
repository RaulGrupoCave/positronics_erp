import { useErp } from '../../context/ErpContext'
import { ROLE } from '../../data/users'
import { needSale } from '../../services/permissions'
import { revokeLink } from '../../services/payments'
import { hasInvoice, LINK_PENDING, netPaid, saleBalance } from '../../services/sales'
import type { Sale } from '../../types'
import { fullDateLabel } from '../../utils/dates'
import { money } from '../../utils/format'
import { OpenButton } from './Access'
import { Button, DataTable, Flag, KeyValue, PanelSection } from '../ui'
import { AdjustmentFlag } from './AdjustmentFlag'

/** Condiciones, cobros, enlaces y factura de una venta dentro de su expediente. */
export function SaleFinanceSection({ sale }: { sale: Sale }) {
  const { save, can } = useErp()
  const canRevoke = needSale(sale.id, ROLE.sales, ROLE.finance)
  const { mode, status, billing, due, supply, accepted } = sale.finance
  const saleId = sale.id
  const balance = saleBalance(sale)

  const revoke = (linkId: string) =>
    save(canRevoke, (draft) => {
      const target = draft.sales.find((s) => s.id === saleId)
      if (target) revokeLink(target, linkId)
    }, 'Solicitud de enlace revocada.')

  return (
    <PanelSection title="Pagos, crédito y facturación">
      <div className="detail-grid">
        <KeyValue label="Modalidad" value={mode} />
        <KeyValue label="Aprobación" value={status} />
        <KeyValue label="Cobrado neto (demo)" value={money(netPaid(sale))} />
        <KeyValue label="Saldo" value={money(balance)} />
        <KeyValue label="Vencimiento" value={fullDateLabel(due)} />
        <KeyValue label="Factura" value={sale.invoice?.status ?? 'No registrada'} />
        <KeyValue label="Emisión" value={billing} />
        <KeyValue label="Disponibilidad" value={supply ? 'Verificada (demo)' : 'Pendiente'} />
        <KeyValue label="Aceptación del cliente" value={accepted ? 'Registrada (demo)' : 'Pendiente'} />
      </div>
      <div className="actions gap">
        {!sale.cancelled && (
          <OpenButton variant="small" overlay={{ type: 'finance-form', saleId }}>
            Condiciones / aprobación
          </OpenButton>
        )}
        {!sale.cancelled && balance > 0 && (
          <>
            <OpenButton variant="small" overlay={{ type: 'payment-link', saleId }}>
              Preparar enlace de pago
            </OpenButton>
            <OpenButton variant="small" overlay={{ type: 'payment-form', saleId }}>
              Registrar cobro demo
            </OpenButton>
          </>
        )}
        <OpenButton variant="small" overlay={{ type: 'invoice-form', saleId }}>
          {hasInvoice(sale) ? 'Ver facturación' : 'Facturación'}
        </OpenButton>
        {!sale.cancelled && (
          <OpenButton variant="small" overlay={{ type: 'adjustment-form', saleId }}>
            Solicitar ajuste
          </OpenButton>
        )}
      </div>
      {sale.links.length > 0 && (
        <div className="gap">
          <DataTable
            heads={['Solicitud de enlace', 'Importe', 'Vence', 'Estado', '']}
            rows={sale.links.map((l) => ({
              key: l.id,
              cells: [
                l.purpose,
                money(l.amount),
                fullDateLabel(l.until),
                <Flag color={l.status === LINK_PENDING ? 'yellow' : undefined}>{l.status}</Flag>,
                l.status === LINK_PENDING && can(canRevoke) ? (
                  <Button variant="small" onClick={() => revoke(l.id)}>
                    Revocar
                  </Button>
                ) : (
                  '—'
                ),
              ],
            }))}
          />
        </div>
      )}
      {sale.payments.length > 0 && (
        <div className="gap">
          <DataTable
            heads={['Cobro demo', 'Referencia', 'Fecha', 'Importe', 'Estado']}
            rows={sale.payments.map((p) => ({
              key: p.id,
              cells: [
                p.method,
                p.reference,
                fullDateLabel(p.date),
                money(p.amount),
                <Flag color="green">{p.status}</Flag>,
              ],
            }))}
          />
        </div>
      )}
      {sale.adjustments.length > 0 && (
        <div className="gap">
          <DataTable
            heads={['Ajuste', 'Importe', 'Estado', '']}
            rows={sale.adjustments.map((a) => ({
              key: a.id,
              cells: [
                a.type,
                money(a.amount),
                <AdjustmentFlag status={a.status} />,
                <OpenButton variant="small" overlay={{ type: 'adjustment-detail', saleId, id: a.id }}>
                  Revisar
                </OpenButton>,
              ],
            }))}
          />
        </div>
      )}
    </PanelSection>
  )
}
