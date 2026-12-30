import { useEffect, useRef } from 'react'
import { useCategories } from '../lib/categories'
import { Stamp, Tick } from './Drawings'
import FactText from './FactText'

function headline(correct, total) {
  if (correct === total) return 'All of it stuck'
  if (correct * 2 >= total) return 'Most of it stuck'
  return 'A fuzzy week. It happens.'
}

export default function ScoreScreen({ week, questions, answers, onRetry, onHistory }) {
  const { colorOf } = useCategories()
  const headingRef = useRef(null)
  useEffect(() => { headingRef.current?.focus({ preventScroll: true }) }, [])

  const isRight = (q, i) => answers[i] === q.correct_index
  const correct = questions.filter(isRight).length

  // One entry per fact, since each fact has a few questions.
  const facts = new Map()
  questions.forEach((q, i) => {
    const entry = facts.get(q.fact_id) || { ...q, right: 0, total: 0 }
    entry.total++
    if (isRight(q, i)) entry.right++
    facts.set(q.fact_id, entry)
  })
  const again = [...facts.values()].filter(f => f.right < f.total)
  const stuck = [...facts.values()].filter(f => f.right === f.total)

  return (
    <main className="score">
      <div className="score-text">
        <p className="date">{week.range}</p>
        <h1 className="display lg" ref={headingRef} tabIndex={-1}>{headline(correct, questions.length)}</h1>
        <div className="stamp-tilt"><Stamp correct={correct} total={questions.length} size="big" /></div>
        <div className="score-actions">
          <button className="btn" onClick={onHistory}>Back to History</button>
          <button className="btn-line solid" onClick={onRetry}>Try again</button>
        </div>
      </div>
      <div className="score-sheet index-card">
        {again.length > 0 && (
          <>
            <h2 className="display md">Worth another look</h2>
            <ul className="again">
              {again.map(f => (
                <li key={f.fact_id} style={{ background: colorOf(f.category) }}>
                  <div><span>{f.topic_name}</span><span>{f.right} of {f.total}</span></div>
                  {f.title && <h3 className="display">{f.title}</h3>}
                  <FactText text={f.fact_text} />
                </li>
              ))}
            </ul>
          </>
        )}
        {stuck.length > 0 && (
          <>
            <h2 className="display md">What stuck</h2>
            <ul className="stuck">
              {stuck.map(f => (
                <li key={f.fact_id}>
                  <span className="chip" style={{ background: colorOf(f.category) }} />
                  {f.topic_name}
                  <Tick />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </main>
  )
}
