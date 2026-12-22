import { Button, Card, DataTable, Metric, PageTitle } from '../components/ui'
import { useErp } from '../context/ErpContext'
import { SALE_STAGE } from '../data/constants'
import { viewTitle } from '../data/navigation'
import { confirmedSales, isClosed } from '../services/sales'
import type { Sale } from '../types'
import { money, sum } from '../utils/format'

export type FinanceMode = 'finance' | 'receivables' | 'payables' | 'treasury' | 'profit'

interface ModeConfig {
  heading: string
  include: (sale: Sale) => boolean
  balance: (sale: Sale) => number
}

const pendingBalance = (s: Sale) => s.amount - s.paid

const modes: Record<FinanceMode, ModeConfig> = {
  finance: {
    heading: 'Operaciones financieras',
    include: (s) => s.stage >= SALE_STAGE.purchaseInvoice,
    balance: pendingBalance,
  },
  receivables: { heading: 'Saldos de clientes', include: (s) => s.paid < s.amount, balance: pendingBalance },
  payables: {
    heading: 'Compromisos estimados de compra',
    include: (s) => !isClosed(s),
    balance: (s) => s.cost - (s.supplierPaid ?? 0),
  },
  treasury: { heading: 'Operaciones financieras', include: () => true, balance: pendingBalance },
  profit: { heading: 'Margen por operación', include: () => true, balance: (s) => s.amount - s.cost },
}

export function FinancePage({ mode }: { mode: FinanceMode }) {
  const { db, openOverlay } = useErp()
  const { heading, include, balance } = modes[mode]
  const sales = confirmedSales(db.sales)
  const amount = sum(sales, (s) => s.amount)
  const paid = sum(sales, (s) => s.paid)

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
          value={money(sum(sales, (s) => s.cost))}
          detail="No equivale a cuentas por pagar"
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
              money(s.cost),
              money(s.paid),
              money(balance(s)),
              <Button variant="small" onClick={() => openOverlay({ type: 'sale-detail', id: s.id })}>
                Abrir
              </Button>,
            ],
          }))}
        />
      </Card>
    </>
  )
}
