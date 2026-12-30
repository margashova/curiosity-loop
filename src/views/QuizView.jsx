import { useState } from 'react'
import { useCategories } from '../lib/categories'
import { shortDay, today, weekKey, weekRange } from '../lib/dates'
import { getProgress, getResults } from '../lib/results'
import { useWeeks } from '../lib/useWeeks'
import { isTaken, plural } from '../lib/weeks'
import { Backdrop, LoopMark } from '../components/Drawings'
import Notice from '../components/Notice'
import WeekQuiz from '../components/WeekQuiz'

// Enough facts to cover this week and the one before it.
const RECENT_FACTS = 30
const PILE_LEFT = [6, 14, 2, 17, 8, 20, 11]
const PILE_TILT = [-3, 2, -1.5, 3, -2.5, 1.5, -2]

export default function QuizView({ onHistory }) {
  const { weeks, loading, error, reload } = useWeeks(RECENT_FACTS)
  const [playing, setPlaying] = useState(null)

  if (playing) return <WeekQuiz week={playing} onBack={() => setPlaying(null)} onHistory={onHistory} />

  const backdrop = <Backdrop ground="quiz" />
  if (loading) return <>{backdrop}<Notice title="Getting your week…" /></>
  if (error) return <>{backdrop}<Notice title="Couldn’t load the quiz" onRetry={reload}>{error}</Notice></>

  const thisKey = weekKey(new Date())
  const results = getResults()
  const current = weeks.find(w => w.key === thisKey && w.questions.length)
  const previous = weeks.find(w => w.key < thisKey && w.questions.length)
  const missed = previous && !isTaken(previous, results) ? previous : null

  return (
    <main className="home">
      {backdrop}
      <div className="home-text">
        <p className="date">{today()}</p>
        <h1 className="display xl">What stuck this week?</h1>
        {current
          ? <ThisWeek week={current} result={results[current.key]} onStart={() => setPlaying(current)} />
          : <p className="lede">Nothing to quiz you on yet for {weekRange(thisKey)}. It fills up as facts arrive on Telegram.</p>}
        {missed && (
          <aside className="catch-up">
            <p><strong>You missed {missed.range}.</strong><br />It’s still here, whenever you like.</p>
            <button className="btn-line" onClick={() => setPlaying(missed)}>Catch up</button>
          </aside>
        )}
      </div>
      {current && <Pile facts={current.facts} />}
    </main>
  )
}

function ThisWeek({ week, result, onStart }) {
  const total = week.questions.length
  const done = getProgress(week.key, week.questions).length
  const label = done ? `Carry on, ${done} of ${total} done` : result ? 'Try again' : 'Start the quiz'

  return (
    <>
      <p className="lede">
        {plural(total, 'question')} from the facts you got on Telegram, {week.range}.
        {result && ` You got ${result.correct} of ${result.total} last time.`}
      </p>
      <button className="btn large" onClick={onStart}>{label}</button>
    </>
  )
}

function Pile({ facts }) {
  const { colorOf } = useCategories()
  return (
    <ul className="pile" aria-label="This week’s topics" style={{ height: (facts.length - 1) * 50 + 170 }}>
      {facts.map((fact, i) => (
        <li key={fact.id} style={{ top: i * 50, left: `${PILE_LEFT[i % 7]}%`, transform: `rotate(${PILE_TILT[i % 7]}deg)` }}>
          <div className="pile-deal" style={{ animationDelay: `${i * 0.08}s` }}>
            <div className="pile-card" style={{ background: colorOf(fact.category) }}>
              <LoopMark crayon width={170} height={78} />
              <span className="display">{fact.topic_name}</span>
              <span>{shortDay(fact.sent_at)}</span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
