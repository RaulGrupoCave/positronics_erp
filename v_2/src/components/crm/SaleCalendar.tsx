import { useErp } from '../../context/ErpContext'
import { isClosed } from '../../services/sales'
import type { Sale } from '../../types'
import { iso, monthInfo } from '../../utils/dates'
import { MonthTools } from './MonthTools'

const weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

interface SaleEvent {
  date: string
  sale: Sale
  label: string
}

const saleEvents = (sales: Sale[]): SaleEvent[] =>
  sales
    .filter((s) => !isClosed(s))
    .flatMap((sale) => [
      { date: sale.targetDate ?? '', sale, label: 'Fecha objetivo' },
      ...(sale.activities ?? []).map((a) => ({ date: a.next, sale, label: a.type || 'Seguimiento' })),
    ])

export function SaleCalendar({ sales }: { sales: Sale[] }) {
  const { crmMonth, openOverlay } = useErp()
  const month = monthInfo(crmMonth)
  const events = saleEvents(sales)
  // Celdas vacías antes del día 1, con la semana empezando en lunes.
  const offset = (new Date(month.start).getUTCDay() + 6) % 7
  const cells = Math.ceil((offset + month.days) / 7) * 7

  return (
    <>
      <MonthTools />
      <div className="crm-calendar-scroll">
        <div className="crm-calendar">
          {weekdays.map((d) => (
            <div key={d} className="calendar-weekday">
              {d}
            </div>
          ))}
          {Array.from({ length: cells }, (_, i) => {
            const day = i - offset + 1
            if (day < 1 || day > month.days) return <div key={i} className="calendar-cell outside" />
            const date = `${crmMonth}-${String(day).padStart(2, '0')}`
            return (
              <div key={i} className={date === iso() ? 'calendar-cell is-today' : 'calendar-cell'}>
                <span className="calendar-day">{day}</span>
                {events
                  .filter((e) => e.date === date)
                  .map((e, j) => (
                    <button
                      key={j}
                      type="button"
                      className="calendar-event"
                      onClick={() => openOverlay({ type: 'sale-detail', id: e.sale.id })}
                    >
                      <b>{e.sale.client}</b>
                      <span>{e.label}</span>
                    </button>
                  ))}
              </div>
            )
          })}
        </div>
      </div>
      <p className="smallnote">
        Fechas objetivo y próximas llamadas, visitas o reuniones registradas en cada operación.
      </p>
    </>
  )
}
