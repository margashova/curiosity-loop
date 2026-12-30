import { useState } from 'react'
import { useCategories } from '../lib/categories'
import { shortDay, weekKey } from '../lib/dates'
import { getProgress, getResults } from '../lib/results'
import { useWeeks } from '../lib/useWeeks'
import { isTaken, plural } from '../lib/weeks'
import { Backdrop, Stamp } from '../components/Drawings'
import FactText from '../components/FactText'
import Notice from '../components/Notice'
import WeekQuiz from '../components/WeekQuiz'

const PAGE = 5
const TAB_OFFSET = [3, 27, 51]
const STAMP_TILT = [-9, 6, -4, 10]

export default function QuizHistoryView() {
  const { weeks, loading, error, reload } = useWeeks()
  const [playing, setPlaying] = useState(null)
  const [filter, setFilter] = useState('all')
  const [shown, setShown] = useState(PAGE)

  // Reload on return, so the week just taken shows as taken.
  const backToList = () => { setPlaying(null); reload(); window.scrollTo(0, 0) }

  if (playing) return <WeekQuiz week={playing} onBack={backToList} onHistory={backToList} />

  const backdrop = <Backdrop ground="history" />
  if (error) return <>{backdrop}<Notice title="Couldn’t load your weeks" onRetry={reload}>{error}</Notice></>
  if (loading && !weeks.length) return <>{backdrop}<Notice title="Finding your weeks…" /></>

  const results = getResults()
  const all = weeks.filter(w => w.questions.length)
  const todo = all.filter(w => !isTaken(w, results))
  const list = filter === 'all' ? all : todo

  function changeFilter(id) {
    setFilter(id)
    setShown(PAGE)
  }

  return (
    <main className="page">
      {backdrop}
      <div className="history-head">
        <div>
          <h1 className="display lg">Every week, still here</h1>
          <p className="lede">Take one you missed, or redo one that’s gone fuzzy.</p>
        </div>
        <div className="filter" role="group" aria-label="Show">
          <button aria-pressed={filter === 'all'} onClick={() => changeFilter('all')}>All weeks</button>
          <button aria-pressed={filter === 'todo'} onClick={() => changeFilter('todo')}>Not taken ({todo.length})</button>
        </div>
      </div>

      {list.length === 0 && (
        <p className="lede">{all.length ? 'You’ve taken every week. Nice.' : 'No weeks yet. Your first one appears with your first fact.'}</p>
      )}
      <ul>
        {list.slice(0, shown).map((week, i) => (
          <WeekFolder key={week.key} week={week} position={i} result={results[week.key]} taken={isTaken(week, results)} onStart={() => setPlaying(week)} />
        ))}
      </ul>
      {list.length > shown && (
        <div className="more">
          <button className="btn-line solid" onClick={() => setShown(shown + PAGE)}>Show more</button>
        </div>
      )}
    </main>
  )
}

function WeekFolder({ week, position, result, taken, onStart }) {
  const { colorOf } = useCategories()
  const [open, setOpen] = useState(false)
  const total = week.questions.length
  const done = getProgress(week.key, week.questions).length
  const added = result ? Math.max(0, total - result.total) : 0

  let status = ''
  if (done) status = `, ${done} answered so far`
  else if (added) status = `, ${added} new since you took it`
  else if (taken && !result) status = ', taken, no score saved here'
  else if (!taken) status = ', not taken yet'

  const topics = [...new Map(week.facts.map(f => [f.topic_name, f.category]))]
  const background = taken ? 'var(--folder-done)' : 'var(--folder)'

  return (
    <li className={`folder ${open ? 'open' : ''}`} style={{ animationDelay: `${(position % PAGE) * 0.07}s` }}>
      <h2 className="tab" style={{ margin: 0, marginLeft: `min(${TAB_OFFSET[position % 3]}%, 100% - 226px)`, background }}>{week.range}</h2>
      <div className="folder-body" style={{ background }}>
        <div className="week-row">
          <div>
            <p>{week.key === weekKey(new Date()) && 'This week, '}{plural(total, 'question')}{status}</p>
            <ul className="pills" aria-label="Topics">
              {topics.map(([name, category]) => <li key={name} style={{ background: colorOf(category) }}>{name}</li>)}
            </ul>
          </div>
          {result && <Stamp correct={result.correct} total={result.total} size="small" tilt={STAMP_TILT[position % 4]} />}
          <div className="week-actions">
            <button className="btn-line link" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide facts' : 'Reread facts'}</button>
            <button className={taken ? 'btn-line' : 'btn'} onClick={onStart}>{done ? 'Carry on' : taken ? 'Try again' : 'Start quiz'}</button>
          </div>
        </div>
        {open && (
          <ul className="facts">
            {week.facts.map(f => (
              <li key={f.id}>
                <p className="fact-meta">
                  <span style={{ background: colorOf(f.category) }}>{f.topic_name}</span>
                  <span>{shortDay(f.sent_at)}</span>
                </p>
                {f.title && <h3 className="display">{f.title}</h3>}
                <FactText text={f.fact_text} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}
