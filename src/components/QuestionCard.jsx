import { Tick, Cross } from './Drawings'

export const LETTERS = ['A', 'B', 'C', 'D']

export default function QuestionCard({ question, options, topic, color, selectedIndex, correctIndex, onSelect, headingRef }) {
  const answered = selectedIndex !== undefined

  function status(i) {
    if (!answered) return ''
    if (i === correctIndex) return 'right'
    return i === selectedIndex ? 'wrong' : ''
  }

  return (
    <div className="question-card">
      <div className="tab plain" style={{ background: color }}>{topic}</div>
      <div className="index-card">
        <h1 className="display" ref={headingRef} tabIndex={-1}>{question}</h1>
        <div className="options">
          {options.map((option, i) => (
            <button key={i} className={`option ${status(i)}`} disabled={answered} onClick={() => onSelect(i)}>
              <span className="display">{LETTERS[i]}</span>
              <span>{option}</span>
              {status(i) === 'right' && <Tick />}
              {status(i) === 'wrong' && <Cross />}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
