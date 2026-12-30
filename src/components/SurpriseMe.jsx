import { useCallback, useEffect, useState } from 'react'
import { useCategories } from '../lib/categories'
import { supabase } from '../lib/supabase'
import { pickIdea, reason } from '../lib/suggestions'

// Postgres and PostgREST codes for a table that isn't there.
const MISSING_TABLE = ['42P01', 'PGRST205']

export default function SurpriseMe({ topics, onAdd }) {
  const { categories, colorOf, labelOf } = useCategories()
  const [ideas, setIdeas] = useState(null) // null until loaded, or 'missing' / 'failed'
  const [idea, setIdea] = useState(null)
  const [shown, setShown] = useState([])
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setIdeas(null)
    supabase
      .from('topic_suggestions')
      .select('id, name, category, tease, because, seen_at')
      .is('added_at', null)
      .then(({ data, error }) => {
        if (!error) return setIdeas(data)
        setIdeas(MISSING_TABLE.includes(error.code) ? 'missing' : 'failed')
      })
  }, [])

  useEffect(load, [load])

  // An idea filed under a removed folder would bring the folder back.
  const hasFolder = i => categories.some(c => c.id === i.category)
  const usable = Array.isArray(ideas) ? ideas.filter(hasFolder) : []

  const mark = (id, field) =>
    supabase.from('topic_suggestions').update({ [field]: new Date().toISOString() }).eq('id', id)
      .then(({ error }) => { if (error) console.error('Could not update the suggestion:', error.message) })

  function surprise() {
    // Once every idea has been round, start again, but never repeat the one showing.
    const next = pickIdea(usable, topics, shown) || pickIdea(usable, topics, idea ? [idea.id] : [])
    if (!next) return
    setShown(prev => (prev.includes(next.id) ? [next.id] : [...prev, next.id]))
    setIdea(next)
    if (!next.seen_at) mark(next.id, 'seen_at')
  }

  async function keep() {
    setSaving(true)
    const saved = await onAdd(idea.name, () => idea.category)
    setSaving(false)
    if (!saved) return
    mark(idea.id, 'added_at')
    setIdeas(prev => prev.filter(i => i.id !== idea.id))
    setIdea(null)
  }

  if (idea && hasFolder(idea)) {
    return (
      <section aria-label="Surprise me" aria-live="polite">
        <div className="idea" key={idea.id}>
          <div className="tab plain" style={{ background: colorOf(idea.category) }}>{labelOf(idea.category)}</div>
          <div className="idea-body">
            <h2 className="display">{idea.name}</h2>
            <p>{idea.tease}</p>
            <p className="why">{reason(idea.because)}</p>
            <div className="idea-actions">
              <button className="btn" onClick={keep} disabled={saving}>Add it</button>
              {pickIdea(usable, topics, [idea.id]) && <button className="btn-line" onClick={surprise}>Another one</button>}
              <button className="btn-line quiet" onClick={() => setIdea(null)}>Not now</button>
            </div>
          </div>
        </div>
      </section>
    )
  }

  const any = pickIdea(usable, topics, [])
  let note = 'Get a topic picked from what you already like.'
  if (ideas === 'failed') note = 'Couldn’t fetch ideas just now.'
  else if (Array.isArray(ideas) && !any) note = 'New ideas arrive with your next daily fact.'
  return (
    <section className="surprise" aria-label="Surprise me">
      <div>
        <h2 className="display md">Out of ideas?</h2>
        {ideas === 'missing'
          ? <p>Surprise me and new categories need one setup step: run the file in <code>supabase/</code> in the Supabase SQL Editor.</p>
          : <p>{note}</p>}
      </div>
      {ideas === 'failed' && <button className="btn-line solid" onClick={load}>Try again</button>}
      {any && <button className="btn-line solid" onClick={surprise}>Surprise me</button>}
    </section>
  )
}
