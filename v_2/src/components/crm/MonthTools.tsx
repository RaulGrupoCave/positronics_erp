import { useErp } from '../../context/ErpContext'
import { currentMonth, monthInfo, shiftMonth } from '../../utils/dates'
import { Button } from '../ui'

export function MonthTools() {
  const { crmMonth, setCrmMonth } = useErp()
  return (
    <div className="month-tools">
      <div className="month-switch">
        <Button variant="small" onClick={() => setCrmMonth(shiftMonth(crmMonth, -1))}>
          Anterior
        </Button>
        <strong>{monthInfo(crmMonth).label}</strong>
        <Button variant="small" onClick={() => setCrmMonth(shiftMonth(crmMonth, 1))}>
          Siguiente
        </Button>
      </div>
      <Button variant="small" onClick={() => setCrmMonth(currentMonth())}>
        Hoy
      </Button>
    </div>
  )
}
