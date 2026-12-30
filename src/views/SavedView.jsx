import { useState } from 'react'
import { useWeeks } from '../lib/useWeeks'
import { plural } from '../lib/weeks'
import { Backdrop } from '../components/Drawings'
import FactCard from '../components/FactCard'
import Notice from '../components/Notice'

const day = date => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

export default function SavedView() {
  const { weeks, loading, error, reload } = useWeeks()
  const [topic, setTopic] = useState(null)
  // Unsaving changes the fact in place, so ask for a redraw.
  const [, setChanges] = useState(0)

  const backdrop = <Backdrop ground="topics" />
  if (error) return <>{backdrop}<Notice title="Couldn’t load your saved facts" onRetry={reload}>{error}</Notice></>
  if (loading && !weeks.length) return <>{backdrop}<Notice title="Finding your favourites…" /></>

  const kept = weeks.flatMap(w => w.facts).filter(f => f.saved_at).sort((a, b) => new Date(b.saved_at) - new Date(a.saved_at))
  const topics = [...new Set(kept.map(f => f.topic_name))]
  const current = topics.includes(topic) ? topic : null
  const list = current ? kept.filter(f => f.topic_name === current) : kept

  return (
    <main className="page">
      {backdrop}
      <h1 className="display lg">Your favourites, kept</h1>
      <p className="lede">{plural(kept.length, 'saved fact')}.</p>
      {kept.length === 0 && <p className="lede">Nothing saved yet. Tap the bookmark on any fact to keep it.</p>}
      {kept.length > 0 && (
        <div className="chips" role="group" aria-label="Topic">
          {[null, ...topics].map(name => (
            <button key={name ?? ''} aria-pressed={current === name} onClick={() => setTopic(name)}>{name ?? 'All'}</button>
          ))}
        </div>
      )}
      <ul className="facts">
        {list.map(f => <FactCard key={f.id} fact={f} date={day(f.sent_at)} onChange={() => setChanges(n => n + 1)} />)}
      </ul>
    </main>
  )
}
