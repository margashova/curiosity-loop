import { useState } from 'react'
import { useCategories } from '../lib/categories'
import { shortDay, today, weekKey, weekRange } from '../lib/dates'
import { getProgress, getResults } from '../lib/results'
import { useSaved } from '../lib/saved'
import { useWeeks } from '../lib/useWeeks'
import { isTaken, plural } from '../lib/weeks'
import { Backdrop } from '../components/Drawings'
import Bookmark from '../components/Bookmark'
import FactCard from '../components/FactCard'
import Notice from '../components/Notice'
import WeekQuiz from '../components/WeekQuiz'

// A weekday means little once the week is over, so show the date then.
const sentOn = date => weekKey(date) === weekKey(new Date())
  ? shortDay(date)
  : new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

// Enough facts to cover this week and the one before it.
const RECENT_FACTS = 30

export default function HomeView({ onHistory, onOpenFact }) {
  const { weeks, loading, error, reload } = useWeeks(RECENT_FACTS)
  const [playing, setPlaying] = useState(null)

  // Reload on return, so the week just taken shows as taken.
  const back = () => { setPlaying(null); reload(); window.scrollTo(0, 0) }
  if (playing) return <WeekQuiz week={playing} onBack={back} onHistory={onHistory} />

  const backdrop = <Backdrop ground="home" />
  if (error) return <>{backdrop}<Notice title="Couldn’t load your facts" onRetry={reload}>{error}</Notice></>
  if (loading && !weeks.length) return <>{backdrop}<Notice title="Getting your facts…" /></>

  const thisKey = weekKey(new Date())
  const results = getResults()
  const week = weeks.find(w => w.key === thisKey)
  const latest = weeks[0]?.facts.at(-1)
  const earlier = week ? week.facts.filter(f => f.id !== latest?.id).reverse() : []
  const previous = weeks.find(w => w.key < thisKey && w.questions.length)
  const missed = previous && !isTaken(previous, results) ? previous : null

  const quiz = week?.questions.length ? week : null
  const result = quiz && results[quiz.key]
  const done = quiz ? getProgress(quiz.key, quiz.questions).length : 0
  const added = result ? Math.max(0, quiz.questions.length - result.total) : 0
  const taken = quiz && !done && !added && isTaken(quiz, results)
  const sunday = new Date().getDay() === 0
  const fromToday = latest && new Date(latest.sent_at).toDateString() === new Date().toDateString()
  const heading = taken ? 'Nicely done' : sunday && quiz ? 'What stuck this week?' : fromToday ? 'Today’s fact' : 'Latest fact'

  return (
    <main className="page">
      {backdrop}
      <p className="home-date">{today()}</p>
      <h1 className="display lg">{heading}</h1>
      <div className={`home ${sunday || taken ? 'quiz-first' : ''}`}>
        <ul className="home-today">
          {latest
            ? <FactCard key={latest.id} fact={latest} date={fromToday ? 'Today' : sentOn(latest.sent_at)} />
            : <li className="lede">Your first fact arrives on Telegram.</li>}
        </ul>
        <div className="home-side">
          <section className="quiz-box" aria-label="Quiz">
            <QuizAction quiz={quiz} result={result} done={done} added={added} taken={taken} sunday={sunday} onStart={() => setPlaying(quiz)} />
          </section>
          {missed && (
            <aside className="catch-up">
              <p><strong>You missed {missed.range}.</strong></p>
              <button className="btn-line link" onClick={() => setPlaying(missed)}>Catch up</button>
            </aside>
          )}
        </div>
        {earlier.length > 0 && (
          <section className="home-earlier">
            <h2 className="display md">Earlier this week</h2>
            <ul>{earlier.map(f => <Row key={f.id} fact={f} onOpen={() => onOpenFact(f.id)} />)}</ul>
          </section>
        )}
      </div>
    </main>
  )
}

function QuizAction({ quiz, result, done, added, taken, sunday, onStart }) {
  if (!quiz) return <p>Nothing to quiz you on yet for {weekRange(weekKey(new Date()))}.</p>

  const total = quiz.questions.length
  const big = sunday ? 'btn large' : 'btn-line'
  let line = `${plural(total, 'question')} from ${sunday ? 'this week’s facts' : 'this week so far'}.`
  let label = sunday ? 'Take this week’s quiz' : 'Quiz me on this week so far'
  let style = big

  if (done) [line, label] = [`${done} of ${total} answered.`, 'Carry on']
  else if (added) [line, label] = [`You got ${result.correct} of ${result.total}. ${plural(added, 'question')} added since.`, 'Take it again']
  else if (taken) [line, label, style] = [result ? `You got ${result.correct} of ${result.total} this week.` : 'You’ve taken this week’s quiz.', 'Retake', 'btn-line']

  return (
    <>
      <p>{line}</p>
      <button className={style} onClick={onStart}>{label}</button>
    </>
  )
}

function Row({ fact, onOpen }) {
  const { colorOf } = useCategories()
  const { saved, toggle } = useSaved(fact)
  return (
    <li>
      <div>
        <span className="tag" style={{ background: colorOf(fact.category) }}>{fact.topic_name}</span>
        <button className="row-title" onClick={onOpen}>{fact.title || `${fact.fact_text.slice(0, 70)}…`}</button>
      </div>
      <Bookmark saved={saved} onToggle={toggle} />
    </li>
  )
}
