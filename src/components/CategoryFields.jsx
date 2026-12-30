import { SWATCHES } from '../lib/categories'

export function CategoryName({ label, value, onChange, autoFocus }) {
  return (
    <label className="field wide">{label}
      <input value={value} onChange={e => onChange(e.target.value)} maxLength={16} placeholder="e.g. Food" autoFocus={autoFocus} required />
    </label>
  )
}

export function Swatches({ value, onChange }) {
  return (
    <div className="swatches" role="group" aria-label="Folder colour">
      {SWATCHES.map(s => (
        <button key={s.color} type="button" aria-label={s.label} aria-pressed={value === s.color} onClick={() => onChange(s.color)} style={{ background: s.color }} />
      ))}
    </div>
  )
}
