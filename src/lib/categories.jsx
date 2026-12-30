import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { supabase, isConfigured } from './supabase'

export const CATEGORY_COLORS = {
  wine: '#F9CDC3',
  design: '#E0D8F3',
  science: '#D3E7C6',
  culture: '#CBE1F3',
}

const capitalise = s => s.charAt(0).toUpperCase() + s.slice(1)

const DEFAULTS = Object.entries(CATEGORY_COLORS).map(([id, color]) => ({ id, label: capitalise(id), color }))
const FALLBACK_COLOR = '#E8DAC2'

export const SWATCHES = [
  { label: 'Butter', color: '#F8E7A6' },
  { label: 'Mint', color: '#C6E8DB' },
  { label: 'Rose', color: '#F6D2E2' },
  { label: 'Sand', color: '#E8DAC2' },
  { label: 'Aqua', color: '#C5E6EA' },
  { label: 'Lime', color: '#E4EBB0' },
]

const CategoriesContext = createContext(null)
export const useCategories = () => useContext(CategoriesContext)

export function CategoriesProvider({ children }) {
  const [categories, setCategories] = useState(DEFAULTS)
  // False until the categories table exists. The four built-in ones still work.
  const [canEdit, setCanEdit] = useState(false)

  useEffect(() => {
    if (!isConfigured) return
    supabase
      .from('categories')
      .select('id, label, color')
      .order('created_at')
      .then(({ data, error }) => {
        if (error) return
        setCategories(data)
        setCanEdit(true)
      })
  }, [])

  const value = useMemo(() => {
    const find = id => categories.find(c => c.id === id)

    // Returns the category's id. An existing name is reused, not duplicated.
    async function add(name, color) {
      const label = capitalise(name.trim())
      const existing = categories.find(c => c.label.toLowerCase() === label.toLowerCase())
      if (existing) return existing.id

      const slug = label.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
      const id = slug && !find(slug) ? slug : `category-${Date.now()}`
      await insert({ id, label, color })
      return id
    }

    async function insert({ id, label, color }) {
      const { error } = await supabase.from('categories').insert({ id, label, color })
      if (error) throw new Error(error.message)
      setCategories(prev => [...prev, { id, label, color }])
    }

    async function remove(id) {
      const { error } = await supabase.from('categories').delete().eq('id', id)
      if (error) throw new Error(error.message)
      setCategories(prev => prev.filter(c => c.id !== id))
    }

    return {
      categories,
      canEdit,
      add,
      restore: insert,
      remove,
      colorOf: id => find(id)?.color || CATEGORY_COLORS[id] || FALLBACK_COLOR,
      labelOf: id => find(id)?.label || capitalise(id || 'Other'),
      freeColor: (SWATCHES.find(s => !categories.some(c => c.color === s.color)) || SWATCHES[0]).color,
    }
  }, [categories, canEdit])

  return <CategoriesContext.Provider value={value}>{children}</CategoriesContext.Provider>
}
