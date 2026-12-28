import { useErp } from '../../context/ErpContext'
import { SALE_STAGE, stages } from '../../data/constants'
import { canSeePrices } from '../../services/permissions'
import { isActive } from '../../services/sales'
import type { Sale } from '../../types'
import { dateLabel, iso } from '../../utils/dates'
import { money } from '../../utils/format'
import { OpenButton } from './Access'
import { DataTable, Flag, MainCell, type FlagColor } from '../ui'

function stageColor(stage: number): FlagColor | undefined {
  if (stage === SALE_STAGE.closed) return 'green'
  if (stage < SALE_STAGE.order) return undefined
  return stage >= SALE_STAGE.dispatch && stage <= SALE_STAGE.delivery ? 'blue' : 'yellow'
}

function TargetDate({ sale }: { sale: Sale }) {
  if (!sale.targetDate) return '—'
  const overdue = isActive(sale) && sale.targetDate < iso()
  return <Flag color={overdue ? 'red' : undefined}>{dateLabel(sale.targetDate)}</Flag>
}

export function SaleTable({ sales, showTarget = false }: { sales: Sale[]; showTarget?: boolean }) {
  const { user } = useErp()
  const showPrices = canSeePrices(user)
  return (
    <DataTable
      heads={[
        'Operación / Cliente',
        'Canal',
        'Responsable',
        'Etapa actual',
        ...(showPrices ? ['Valor', 'Cobrado'] : []),
        ...(showTarget ? ['Fecha objetivo'] : []),
        '',
      ]}
      rows={sales.map((s) => ({
        key: s.id,
        cells: [
          <MainCell title={s.client} detail={s.id} />,
          s.channel,
          s.owner,
          s.cancelled ? <Flag color="red">Cancelada</Flag> : <Flag color={stageColor(s.stage)}>{stages[s.stage]}</Flag>,
          ...(showPrices ? [money(s.amount), money(s.paid)] : []),
          ...(showTarget ? [<TargetDate key="target" sale={s} />] : []),
          <OpenButton variant="small" overlay={{ type: 'sale-detail', id: s.id }}>
            Abrir
          </OpenButton>,
        ],
      }))}
    />
  )
}
