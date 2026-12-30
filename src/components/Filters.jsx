import { useId, useState } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'

export default function Filters({ value, onSearch, count, reset, children }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return <div className="filter-bar" onKeyDown={event => {
    if (event.key === 'Escape' && open) {
      setOpen(false)
      event.currentTarget.querySelector('button').focus()
    }
  }}>
    <div className="filter-line">
      <label><Search size={18} /><input type="search" value={value} onChange={event => onSearch(event.target.value)} aria-label="Search vehicles" placeholder="Search vehicles" /></label>
      <button aria-label="Filters" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <SlidersHorizontal size={20} />{count > 0 && <span>{count}</span>}
      </button>
    </div>
    <div id={id} hidden={!open} className="filter-panel">
      {children}
      <button onClick={reset}>Reset filters</button>
      <button onClick={() => setOpen(false)}>Show results</button>
    </div>
  </div>
}
