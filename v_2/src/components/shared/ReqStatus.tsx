import { reqStages } from '../../data/constants'
import { isDueSoon, isLate, isOpen, needsApproval } from '../../services/requirements'
import type { Requirement } from '../../types'
import { Flag } from '../ui'

export function ReqStatus({ request }: { request: Requirement }) {
  if (!isOpen(request)) return <Flag color="green">Entregado</Flag>
  if (isLate(request)) return <Flag color="red">Atrasado</Flag>
  if (isDueSoon(request)) return <Flag color="yellow">Por vencer</Flag>
  return <Flag color={needsApproval(request) ? 'yellow' : 'blue'}>{reqStages[request.stage]}</Flag>
}
