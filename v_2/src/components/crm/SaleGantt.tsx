import type { CSSProperties } from 'react'
import { useErp } from '../../context/ErpContext'
import { stages } from '../../data/constants'
import { isClosed } from '../../services/sales'
import type { Sale } from '../../types'
import { DAY_MS, dateLabel, iso, monthInfo, utcDay, type MonthInfo } from '../../utils/dates'
import { MonthTools } from './MonthTools'

/** Posición horizontal (0-100) de una fecha dentro del mes. */
const position = (date: number, month: MonthInfo) =>
  Math.max(0, Math.min(100, ((date - month.start) / DAY_MS / month.days) * 100))

interface GanttBarProps {
  from: number
  to: number
  kind: 'actual' | 'planned'
  month: MonthInfo
}

function GanttBar({ from, to, kind, month }: GanttBarProps) {
  if (!Number.isFinite(from) || !Number.isFinite(to) || from > to || to < month.start || from >= month.end)
    return null
  const left = position(from, month)
  const right = position(to + DAY_MS, month)
  return (
    <span
      className={`gantt-bar ${kind}`}
      style={{ left: `${left}%`, width: `${Math.max(2, right - left)}%` }}
      title={kind === 'actual' ? 'Periodo transcurrido' : 'Periodo planificado'}
    />
  )
}

export function SaleGantt({ sales }: { sales: Sale[] }) {
  const { crmMonth, openOverlay } = useErp()
  const month = monthInfo(crmMonth)
  const today = utcDay(iso())
  const todayIndex = (today - month.start) / DAY_MS
  const gridStyle = { '--gantt-days': month.days } as CSSProperties
  const todayMarker = todayIndex >= 0 && todayIndex < month.days && (
    <span className="today-marker" style={{ left: `${((todayIndex + 0.5) / month.days) * 100}%` }} />
  )

  return (
    <>
      <MonthTools />
      <div className="gantt-legend">
        <span>
          <i className="legend-actual" /> Tiempo transcurrido
        </span>
        <span>
          <i className="legend-planned" /> Tiempo planificado
        </span>
        <span>
          <i className="legend-target" /> Fecha objetivo
        </span>
      </div>
      <div className="gantt-scroll">
        <div className="gantt-inner">
          <div className="gantt-grid" style={gridStyle}>
            <div className="gantt-label">Operación / fecha objetivo</div>
            <div className="gantt-dates">
              {Array.from({ length: month.days }, (_, i) => (
                <span key={i} className={i === todayIndex ? 'today-tick' : undefined}>
                  {(i % 7 === 0 || i === todayIndex || i === month.days - 1) && i + 1}
                </span>
              ))}
              {todayMarker}
            </div>
          </div>
          {sales.map((s) => {
            const start = utcDay(s.created)
            const target = utcDay(s.targetDate)
            const end = isClosed(s) ? utcDay(s.closedAt || s.closed) : today
            const actualEnd = Number.isFinite(end) ? Math.max(start, end) : start
            return (
              <div key={s.id} className="gantt-grid" style={gridStyle}>
                <button
                  type="button"
                  className="gantt-label gantt-link"
                  onClick={() => openOverlay({ type: 'sale-detail', id: s.id })}
                >
                  <strong>{s.client}</strong>
                  <span>
                    {stages[s.stage]} ·{' '}
                    {s.targetDate ? `Objetivo ${dateLabel(s.targetDate)}` : 'Sin fecha objetivo'}
                  </span>
                </button>
                <div className="gantt-track">
                  <GanttBar from={start} to={actualEnd} kind="actual" month={month} />
                  {!isClosed(s) && target > actualEnd && (
                    <GanttBar from={actualEnd + DAY_MS} to={target} kind="planned" month={month} />
                  )}
                  {target >= month.start && target < month.end && (
                    <span
                      className="gantt-target"
                      title="Fecha objetivo"
                      style={{ left: `${position(target, month) + 50 / month.days}%` }}
                    />
                  )}
                  {todayMarker}
                </div>
              </div>
            )
          })}
          {!sales.length && <div className="empty">Sin operaciones para los filtros.</div>}
        </div>
      </div>
      <p className="smallnote">
        La barra parte del registro de la operación. Las fechas objetivo se editan al abrirla; las ventas cerradas
        sin fecha histórica muestran solo el registro inicial. No se inventan fechas de cierre.
      </p>
    </>
  )
}
