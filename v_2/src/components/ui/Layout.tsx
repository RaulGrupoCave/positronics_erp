import type { ReactNode } from 'react'
import type { IconName } from '../../data/iconPaths'
import { Icon } from './Icon'

interface PageTitleProps {
  title: string
  subtitle: string
  children?: ReactNode
}

/** Encabezado de página; los hijos son los botones de acción. */
export function PageTitle({ title, subtitle, children }: PageTitleProps) {
  return (
    <div className="title-row">
      <div>
        <h1>{title}</h1>
        <p className="sub">{subtitle}</p>
      </div>
      <div className="actions">{children}</div>
    </div>
  )
}

interface CardProps {
  title: string
  action?: ReactNode
  className?: string
  children: ReactNode
}

export function Card({ title, action, className = '', children }: CardProps) {
  return (
    <section className={`card ${className}`.trim()}>
      <div className="card-header">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

interface MetricProps {
  label: string
  value: ReactNode
  detail: string
  icon: IconName
}

export function Metric({ label, value, detail, icon }: MetricProps) {
  return (
    <div className="card metric">
      <div className="metric-top">
        <span className="metric-label">{label}</span>
        <div className="metric-icon">
          <Icon name={icon} />
        </div>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-detail">{detail}</div>
    </div>
  )
}

export interface MiniStat {
  value: ReactNode
  label: string
  alert?: boolean
}

export function MiniStats({ items }: { items: MiniStat[] }) {
  return (
    <div className="mini-stats">
      {items.map((item) => (
        <div key={item.label} className={item.alert ? 'mini-stat late' : 'mini-stat'}>
          <strong>{item.value}</strong>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  )
}

interface BarProps {
  label: string
  value: string
  percent: number
  tone?: 'gray' | 'light'
}

export function Bar({ label, value, percent, tone }: BarProps) {
  return (
    <div className="barrow">
      <div className="barlabel">
        <span>{label}</span>
        <b>{value}</b>
      </div>
      <div className="bartrack">
        <div
          className={tone ? `barfill ${tone}` : 'barfill'}
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
    </div>
  )
}

export function RowLine({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="rowline">
      <span>{label}</span>
      {children}
    </div>
  )
}

export function KeyValue({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="kv">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="stepper">
      {steps.map((step, i) => (
        <span key={step} className={`step ${i === current ? 'current' : i < current ? 'done' : ''}`.trim()}>
          {step}
        </span>
      ))}
    </div>
  )
}
