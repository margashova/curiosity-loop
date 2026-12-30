import { useRef, useState } from 'react'
import { plural } from '../lib/weeks'

export default function TopicItem({ topic, onPause, onRename, onDelete }) {
  const [draft, setDraft] = useState(null)
  const cancelled = useRef(false)
  const editing = draft !== null

  function save() {
    const name = draft?.trim()
    if (!cancelled.current && name && name !== topic.name) onRename(topic, name)
    cancelled.current = false
    setDraft(null)
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape') cancelled.current = true
    if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur()
  }

  return (
    <li className={`topic ${topic.paused ? 'paused' : ''}`}>
      {editing ? (
        <input aria-label="Topic name" autoFocus value={draft} onChange={e => setDraft(e.target.value)} onBlur={save} onKeyDown={handleKeyDown} />
      ) : (
        <button className="topic-name" title="Rename" onClick={() => setDraft(topic.name)}>
          <strong>{topic.name}</strong>
          <span>{plural(topic.total_facts || 0, 'fact')}{topic.paused && ', paused'}</span>
        </button>
      )}
      <button className="btn-line quiet" aria-label={`${topic.paused ? 'Resume' : 'Pause'} ${topic.name}`} onClick={() => onPause(topic, !topic.paused)}>
        {topic.paused ? 'Resume' : 'Pause'}
      </button>
      <button className="btn-line quiet icon" aria-label={`Remove ${topic.name}`} onClick={() => onDelete(topic)}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
          <path d="M4 4 L16 16 M16 4 L4 16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </button>
    </li>
  )
}
