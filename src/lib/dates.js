// Weeks run Monday to Sunday in the reader's own time zone.
// toISOString() would use UTC and put late-evening facts in the wrong week.

export function startOfWeek(date) {
  const d = new Date(date)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  d.setHours(0, 0, 0, 0)
  return d
}

// The Monday as YYYY-MM-DD. Used as the key in quiz_results.
export function weekKey(date) {
  const d = startOfWeek(date)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function weekRange(key) {
  const [y, m, d] = key.split('-').map(Number)
  const monday = new Date(y, m - 1, d)
  const sunday = new Date(y, m - 1, d + 6)
  const sameMonth = monday.getMonth() === sunday.getMonth()
  const start = monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const end = sameMonth
    ? sunday.getDate()
    : sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const thisYear = new Date().getFullYear()
  const recent = monday.getFullYear() === thisYear || sunday.getFullYear() === thisYear
  const year = recent ? '' : `, ${sunday.getFullYear()}`
  return `${start} – ${end}${year}`
}

export const shortDay = date => new Date(date).toLocaleDateString('en-US', { weekday: 'short' })

export const today = () =>
  new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
