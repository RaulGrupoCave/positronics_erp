import { ADJUSTMENT_CONFIRMED, ADJUSTMENT_REQUESTED } from '../../data/constants'
import { Flag, type FlagColor } from '../ui'

const colors: Record<string, FlagColor | undefined> = {
  [ADJUSTMENT_REQUESTED]: 'yellow',
  [ADJUSTMENT_CONFIRMED]: 'green',
}

export function AdjustmentFlag({ status }: { status: string }) {
  return <Flag color={colors[status]}>{status}</Flag>
}
