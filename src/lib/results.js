// Scores and half-finished quizzes live in this browser only.
//   quiz_results:  { "2026-05-18": { correct: 7, total: 10 } }
//   quiz_progress: { "2026-05-18": { ids: [question ids], answers: [option index] } }

function read(name) {
  try {
    return JSON.parse(localStorage.getItem(name)) || {}
  } catch {
    return {}
  }
}

function write(name, value) {
  try {
    localStorage.setItem(name, JSON.stringify(value))
  } catch {
    // Storage is full or blocked. The quiz still works, it just isn't remembered.
  }
}

export const getResults = () => read('quiz_results')

export function saveResult(week, correct, total) {
  write('quiz_results', { ...getResults(), [week]: { correct, total } })
  clearProgress(week)
}

// Facts can arrive mid-week, so saved answers count as long as the questions
// they belong to are still the first ones in the quiz.
export function getProgress(week, questions) {
  const saved = read('quiz_progress')[week]
  if (!Array.isArray(saved?.ids) || !Array.isArray(saved.answers) || !saved.answers.length) return []
  const matches = saved.ids.every((id, i) => questions[i]?.id === id)
  return matches && saved.answers.length <= saved.ids.length ? saved.answers : []
}

export function saveProgress(week, questions, answers) {
  write('quiz_progress', {
    ...read('quiz_progress'),
    [week]: { ids: questions.map(q => q.id), answers },
  })
}

export function clearProgress(week) {
  const all = read('quiz_progress')
  delete all[week]
  write('quiz_progress', all)
}
