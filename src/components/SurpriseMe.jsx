import { useEffect, useState } from 'react'
import { useCategories } from '../lib/categories'
import { supabase } from '../lib/supabase'
import { pickIdea, reason } from '../lib/suggestions'

export default function SurpriseMe({ topics, onAdd }) {
  const { colorOf, labelOf } = useCategories()
  const [ideas, setIdeas] = useState(null) // null until loaded, false if the table isn't there
  const [idea, setIdea] = useState(null)
  const [shown, setShown] = useState([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    supabase
      .from('topic_suggestions')
      .select('id, name, category, tease, because, seen_at')
      .is('added_at', null)
      .then(({ data, error }) => setIdeas(error ? false : data))
  }, [])

  const mark = (id, field) =>
    supabase.from('topic_suggestions').update({ [field]: new Date().toISOString() }).eq('id', id)
      .then(({ error }) => { if (error) console.error('Could not update the suggestion:', error.message) })

  function surprise() {
    // Once every idea has been round, start again, but never repeat the one showing.
    const next = pickIdea(ideas, topics, shown) || pickIdea(ideas, topics, idea ? [idea.id] : [])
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

  if (idea) {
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
              <button className="btn-line" onClick={surprise}>Another one</button>
              <button className="btn-line quiet" onClick={() => setIdea(null)}>Not now</button>
            </div>
          </div>
        </div>
      </section>
    )
  }

  const any = ideas && pickIdea(ideas, topics, [])
  return (
    <section className="surprise" aria-label="Surprise me">
      <div>
        <h2 className="display md">Out of ideas?</h2>
        {ideas === false
          ? <p>Surprise me and new categories need one setup step: run the file in <code>supabase/</code> in the Supabase SQL Editor.</p>
          : ideas && !any
            ? <p>New ideas arrive with your next daily fact.</p>
            : <p>Get a topic picked from what you already like.</p>}
      </div>
      {any && <button className="btn-line solid" onClick={surprise}>Surprise me</button>}
    </section>
  )
}
