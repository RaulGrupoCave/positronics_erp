import type { ReactNode } from 'react'

export interface TableRow {
  key: string | number
  cells: ReactNode[]
}

export function DataTable({ heads, rows }: { heads: string[]; rows: TableRow[] }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {heads.map((head, i) => (
              <th key={i}>{head}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              {row.cells.map((cell, i) => (
                <td key={i}>{cell}</td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={heads.length} className="empty">
                No hay registros para esta vista.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

/** Celda principal con una línea secundaria. */
export function MainCell({ title, detail }: { title: string; detail: string }) {
  return (
    <>
      <div className="maincell">{title}</div>
      <div className="subcell">{detail}</div>
    </>
  )
}
