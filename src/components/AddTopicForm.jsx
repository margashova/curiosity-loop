import { useState } from 'react'
import { useCategories } from '../lib/categories'
import { CategoryName, Swatches } from './CategoryFields'

const NEW = '__new__'

export default function AddTopicForm({ category, onCategoryChange, onAdd, nameRef }) {
  const { categories, canEdit, add, freeColor } = useCategories()
  const [name, setName] = useState('')
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(null)
  const [saving, setSaving] = useState(false)

  const selected = categories.some(c => c.id === category) || category === NEW ? category : categories[0]?.id ?? NEW

  async function handleSubmit(e) {
    e.preventDefault()
    const topic = name.trim()
    if (!topic || (selected === NEW && !newName.trim())) return
    setSaving(true)
    const saved = await onAdd(topic, () => (selected === NEW ? add(newName, newColor || freeColor) : selected))
    setSaving(false)
    if (!saved) return
    onCategoryChange(saved)
    setName('')
    setNewName('')
    setNewColor(null)
  }

  return (
    <form className="add-card" onSubmit={handleSubmit}>
      <h2 className="display md">Add a topic</h2>
      <label className="field wide">Topic
        <input ref={nameRef} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Japanese joinery" required />
      </label>
      <label className="field">Category
        <select value={selected} onChange={e => onCategoryChange(e.target.value)}>
          {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          {canEdit && <option value={NEW}>New category…</option>}
        </select>
      </label>
      {selected === NEW && (
        <div className="new-in-form">
          <CategoryName label="Name the category" value={newName} onChange={setNewName} />
          <Swatches value={newColor || freeColor} onChange={setNewColor} />
        </div>
      )}
      <button className="btn" type="submit" disabled={saving}>{saving ? 'Adding…' : 'Add topic'}</button>
    </form>
  )
}
