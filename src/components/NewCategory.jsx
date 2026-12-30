import { useState } from 'react'
import { useCategories } from '../lib/categories'
import { CategoryName, Swatches } from './CategoryFields'

export default function NewCategory({ onCreate }) {
  const { freeColor } = useCategories()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [picked, setPicked] = useState(null)
  const color = picked || freeColor

  function close() {
    setOpen(false)
    setName('')
    setPicked(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (name.trim() && await onCreate(name, color)) close()
  }

  if (!open) {
    return (
      <button className="new-folder" onClick={() => setOpen(true)}>
        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26">
          <path d="M13 3 C13.6 10 12.6 16 13 23 M3 13 C10 12.4 16 13.6 23 13" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
        </svg>
        New category
      </button>
    )
  }

  return (
    <section className="rise" aria-label="New category">
      <div className="tab" style={{ background: color }}>{name.trim() || 'New category'}</div>
      <form className="folder-form" onSubmit={handleSubmit} style={{ background: color }}>
        <CategoryName label="Category name" value={name} onChange={setName} autoFocus />
        <Swatches value={color} onChange={setPicked} />
        <div className="idea-actions">
          <button className="btn" type="submit">Make folder</button>
          <button className="btn-line quiet" type="button" onClick={close}>Cancel</button>
        </div>
      </form>
    </section>
  )
}
