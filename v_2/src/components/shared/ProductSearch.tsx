import { useId, useState, type KeyboardEvent } from 'react'
import { searchPriceList } from '../../services/priceList'
import type { PriceItem } from '../../types'
import { money } from '../../utils/format'

const MAX_RESULTS = 40

interface ProductSearchProps {
  items: PriceItem[]
  selected?: PriceItem
  onSelect: (item?: PriceItem) => void
}

/** Buscador de la lista de precios por nombre o código, con ratón o teclado. */
export function ProductSearch({ items, selected, onSelect }: ProductSearchProps) {
  const listId = useId()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const found = open ? searchPriceList(items, text) : []
  const results = found.slice(0, MAX_RESULTS)
  const optionId = (index: number) => `${listId}-${index}`

  const show = () => {
    setOpen(true)
    setActive(0)
  }
  const choose = (item?: PriceItem) => {
    if (!item || item.price === null) return
    onSelect(item)
    setText('')
    setOpen(false)
  }
  const move = (index: number) => {
    setActive(index)
    document.getElementById(optionId(index))?.scrollIntoView({ block: 'nearest' })
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) show()
      else if (results.length)
        move((active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
    } else if (e.key === 'Enter' && open) {
      e.preventDefault()
      choose(results[active])
    } else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div className="product-search wide">
      <label className="field">
        <span>Producto</span>
        <input
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && results.length ? optionId(active) : undefined}
          autoComplete="off"
          placeholder="Escribe el nombre o el código"
          value={selected ? selected.name : text}
          onFocus={show}
          onClick={() => !open && show()}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          onChange={(e) => {
            if (selected) onSelect(undefined)
            setText(e.target.value)
            show()
          }}
        />
      </label>
      {open && (
        // Evita que el campo pierda el foco, y la lista se cierre, antes de registrar el clic.
        <div className="product-options" onMouseDown={(e) => e.preventDefault()}>
          <ul id={listId} role="listbox" aria-label="Productos">
            {results.map((item, i) => (
              <li
                key={item.code}
                id={optionId(i)}
                role="option"
                aria-selected={i === active}
                aria-disabled={item.price === null}
                className={i === active ? 'product-option on' : 'product-option'}
                onClick={() => choose(item)}
              >
                <span>
                  {item.name}
                  <span className="subcell">Código {item.code}</span>
                </span>
                <strong>{item.price === null ? 'Sin precio' : money(item.price)}</strong>
              </li>
            ))}
          </ul>
          {!results.length && <p className="smallnote">No hay productos que coincidan.</p>}
          {found.length > results.length && (
            <p className="smallnote">
              Se muestran {results.length} de {found.length}. Escribe más para acotar la búsqueda.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
