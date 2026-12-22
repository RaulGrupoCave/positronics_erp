import type { CrmViewMode, ReqViewMode } from '../types'
import type { IconName } from './iconPaths'

export interface ViewOption<T extends string> {
  value: T
  label: string
  icon: IconName
}

export const reqViewOptions: ViewOption<ReqViewMode>[] = [
  { value: 'kanban', label: 'Kanban', icon: 'kanban' },
  { value: 'table', label: 'Tabla', icon: 'table' },
]

export const crmViewOptions: ViewOption<CrmViewMode>[] = [
  ...reqViewOptions,
  { value: 'gantt', label: 'Gantt', icon: 'gantt' },
  { value: 'calendar', label: 'Calendario', icon: 'calendar' },
]
