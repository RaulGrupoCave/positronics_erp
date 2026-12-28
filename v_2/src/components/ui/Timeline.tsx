import type { LogEntry } from '../../types'
import { dateTimeLabel } from '../../utils/dates'

/** Historial de actividad, de lo más reciente a lo más antiguo. */
export function Timeline({ log }: { log: LogEntry[] }) {
  return (
    <div className="timeline gap">
      {[...log].reverse().map((entry, i) => (
        <div key={i} className="timeline-item">
          {entry.msg}
          <span>
            {dateTimeLabel(entry.at)} · {entry.by ?? 'Sin registrar'}
          </span>
        </div>
      ))}
      {!log.length && <div className="secondary">Sin actividad adicional.</div>}
    </div>
  )
}
