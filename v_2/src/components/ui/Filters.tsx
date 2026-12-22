import type { ViewOption } from '../../data/viewOptions'
import { Icon } from './Icon'

interface SearchBoxProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
  label: string
}

export function SearchBox({ value, onChange, placeholder, label }: SearchBoxProps) {
  return (
    <div className="search">
      <Icon name="search" />
      <input
        value={value}
        placeholder={placeholder}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

interface FilterSelectProps {
  label: string
  value: string
  options: (string | { value: string; label: string })[]
  onChange: (value: string) => void
}

export function FilterSelect({ label, value, options, onChange }: FilterSelectProps) {
  return (
    <label className="filter-label">
      <span>{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((option) => {
          const item = typeof option === 'string' ? { value: option, label: option } : option
          return (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          )
        })}
      </select>
    </label>
  )
}

interface ViewTabsProps<T extends string> {
  options: ViewOption<T>[]
  value: T
  onChange: (value: T) => void
}

export function ViewTabs<T extends string>({ options, value, onChange }: ViewTabsProps<T>) {
  return (
    <div className="view-tabs" role="group" aria-label="Tipo de vista">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={option.value === value ? 'view-tab on' : 'view-tab'}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          <Icon name={option.icon} />
          {option.label}
        </button>
      ))}
    </div>
  )
}
