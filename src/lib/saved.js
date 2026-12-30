import { useState } from 'react'
import { supabase } from './supabase'

// Whether one fact is in the library, and how to change that.
export function useSaved(fact, onChange) {
  const [saved, setSaved] = useState(Boolean(fact?.saved_at))
  const [failed, setFailed] = useState(false)

  async function toggle() {
    const next = !saved
    const savedAt = next ? new Date().toISOString() : null
    setSaved(next)
    setFailed(false)
    const { error } = await supabase.from('facts').update({ saved_at: savedAt }).eq('id', fact.id)
    if (error) {
      setSaved(!next)
      setFailed(true)
      return
    }
    fact.saved_at = savedAt
    onChange?.()
  }

  return { saved, failed, toggle }
}
