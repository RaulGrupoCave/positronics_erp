import { OpenButton } from '../components/shared/Access'
import { Card, DataTable, Metric, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { viewTitle } from '../data/navigation'
import { hasPendingCost } from '../services/quotes'
import { confirmedSales, isClosed } from '../services/sales'
import type { Sale } from '../types'
import { money, sum } from '../utils/format'

const COST_PENDING = 'Costo pendiente'

export type FinanceMode = 'payables' | 'treasury' | 'profit'

interface ModeConfig {
  heading: string
  include: (sale: Sale) => boolean
  balance: (sale: Sale) => number
  /** El saldo depende del costo, que puede estar pendiente. */
  usesCost?: boolean
}

const modes: Record<FinanceMode, ModeConfig> = {
  payables: {
    heading: 'Compromisos estimados de compra',
    include: (s) => !isClosed(s),
    balance: (s) => s.cost - (s.supplierPaid ?? 0),
    usesCost: true,
  },
  treasury: { heading: 'Operaciones financieras', include: () => true, balance: (s) => s.amount - s.paid },
  profit: { heading: 'Margen por operación', include: () => true, balance: (s) => s.amount - s.cost, usesCost: true },
}

export function FinancePage({ mode }: { mode: FinanceMode }) {
  const { db } = useErp()
  const { heading, include, balance, usesCost } = modes[mode]
  const sales = confirmedSales(db.sales)
  const amount = sum(sales, (s) => s.amount)
  const paid = sum(sales, (s) => s.paid)
  const costedSales = sales.filter((s) => !hasPendingCost(s.lines))
  const pendingCosts = sales.length - costedSales.length

  return (
    <>
      <PageTitle
        title={viewTitle(mode)}
        subtitle="Consulta financiera del flujo maestro · no es un proceso separado"
      />
      <div className="grid g4">
        <Metric label="Ventas confirmadas" value={money(amount)} detail="Órdenes aprobadas" icon="cart" />
        <Metric
          label="Cobros registrados"
          value={money(paid)}
          detail="No equivale al saldo bancario"
          icon="wallet"
        />
        <Metric
          label="Saldo por cobrar"
          value={money(amount - paid)}
          detail="Según las ventas registradas"
          icon="credit"
        />
        <Metric
          label="Costos directos estimados"
          value={money(sum(costedSales, (s) => s.cost))}
          detail={pendingCosts ? `Sin contar ${pendingCosts} con costo pendiente` : 'No equivale a cuentas por pagar'}
          icon="pie"
        />
      </div>
      <Card title={heading} className="gap">
        <DataTable
          heads={['Operación', 'Cliente', 'Venta', 'Costo estimado', 'Cobrado', 'Saldo / margen', '']}
          rows={sales.filter(include).map((s) => ({
            key: s.id,
            cells: [
              s.id,
              s.client,
              money(s.amount),
              hasPendingCost(s.lines) ? COST_PENDING : money(s.cost),
              money(s.paid),
              usesCost && hasPendingCost(s.lines) ? COST_PENDING : money(balance(s)),
              <OpenButton variant="small" overlay={{ type: 'sale-detail', id: s.id }}>
                Abrir
              </OpenButton>,
            ],
          }))}
        />
      </Card>
    </>
  )
}
