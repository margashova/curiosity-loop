import { useEffect, useRef, useState } from 'react'
import { useCategories } from '../lib/categories'
import { getProgress, saveProgress, saveResult } from '../lib/results'
import { markQuizzed } from '../lib/weeks'
import { Backdrop } from './Drawings'
import QuestionCard, { LETTERS } from './QuestionCard'
import ScoreScreen from './ScoreScreen'

// One week's quiz, from first question to score. Used by Quiz and History.
export default function WeekQuiz({ week, onBack, onHistory }) {
  const { colorOf } = useCategories()
  const { questions } = week
  const [answers, setAnswers] = useState(() => getProgress(week.key, questions))
  const [index, setIndex] = useState(() => Math.min(answers.length, questions.length - 1))
  const [finished, setFinished] = useState(false)
  const headingRef = useRef(null)
  const nextRef = useRef(null)

  const q = questions[index]
  const picked = answers[index]
  const answered = picked !== undefined
  const isLast = index === questions.length - 1

  // Keep keyboard and screen reader users where the action is.
  useEffect(() => {
    if (finished) return
    window.scrollTo(0, 0)
    headingRef.current?.focus({ preventScroll: true })
  }, [index, finished])

  useEffect(() => {
    if (!answered || finished) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    nextRef.current?.focus({ preventScroll: true })
    nextRef.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' })
  }, [answered, index, finished])

  function select(i) {
    const next = [...answers]
    next[index] = i
    setAnswers(next)
    saveProgress(week.key, questions, next)
  }

  function next() {
    if (!isLast) return setIndex(index + 1)
    const correct = questions.filter((question, i) => answers[i] === question.correct_index).length
    saveResult(week.key, correct, questions.length)
    markQuizzed(week)
    setFinished(true)
    window.scrollTo(0, 0)
  }

  function retry() {
    setAnswers([])
    setIndex(0)
    setFinished(false)
  }

  if (finished) {
    return (
      <>
        <Backdrop ground="score" />
        <ScoreScreen week={week} questions={questions} answers={answers} onRetry={retry} onHistory={onHistory} />
      </>
    )
  }

  const progress = `${index + 1} of ${questions.length}`
  return (
    <main>
      <Backdrop ground="question" />
      <div className="play-bar">
        <button className="btn-line" onClick={onBack}>← Back</button>
        <div className={`segments ${questions.length > 10 ? 'many' : ''}`} aria-hidden="true">
          {questions.map((question, i) => (
            <span key={question.id} className={answers[i] === undefined ? '' : answers[i] === question.correct_index ? 'right' : 'wrong'} />
          ))}
        </div>
        <span>{progress}</span>
      </div>
      <div className="question">
        <QuestionCard
          key={q.id}
          question={q.question}
          options={q.options}
          topic={q.topic_name}
          color={colorOf(q.category)}
          selectedIndex={picked}
          correctIndex={q.correct_index}
          onSelect={select}
          headingRef={headingRef}
        />
        <div aria-live="polite">
          {answered && (
            <>
              <div className="sticky">
                <h2 className="display">{picked === q.correct_index ? 'Yes, that’s it' : `Not quite. It’s ${LETTERS[q.correct_index]}`}</h2>
                <p>{q.explanation}</p>
              </div>
              <button className="btn" ref={nextRef} onClick={next}>{isLast ? 'See how you did' : 'Next question'}</button>
            </>
          )}
        </div>
      </div>
    </main>
  )
}
