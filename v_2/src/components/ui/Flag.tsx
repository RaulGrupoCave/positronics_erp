import type { ReactNode } from 'react'

export type FlagColor = 'red' | 'green' | 'yellow' | 'blue'

export function Flag({ color, children }: { color?: FlagColor; children: ReactNode }) {
  return <span className={color ? `flag ${color}` : 'flag'}>{children}</span>
}
