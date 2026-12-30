import { supabase } from './supabase'
import { weekKey, weekRange } from './dates'

const PAGE_SIZE = 1000

// Loads facts with their questions and groups them by week, newest week first.
export async function fetchWeeks({ limit } = {}) {
  // Supabase caps how many rows one request returns, so read until we have all we want.
  const facts = []
  let total = Infinity
  while (facts.length < total) {
    const { data, count, error } = await supabase
      .from('facts')
      .select('id, topic_name, category, fact_text, sent_at, quizzed, quiz_questions(id, question, options, correct_index, explanation)', { count: 'exact' })
      .order('sent_at', { ascending: false })
      .order('id')
      .order('id', { referencedTable: 'quiz_questions' })
      .range(facts.length, (limit || facts.length + PAGE_SIZE) - 1)
    if (error) throw new Error(error.message)
    if (!data.length) break
    facts.push(...data)
    total = Math.min(count ?? Infinity, limit || Infinity)
  }
  return groupByWeek(facts)
}

export function groupByWeek(facts) {
  const weeks = new Map()
  for (const fact of facts) {
    if (!fact.sent_at) continue
    const key = weekKey(fact.sent_at)
    if (!weeks.has(key)) weeks.set(key, [])
    weeks.get(key).push(fact)
  }
  return [...weeks.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([key, list]) => {
      const ordered = [...list].sort((a, b) => new Date(a.sent_at) - new Date(b.sent_at))
      return {
        key,
        range: weekRange(key),
        facts: ordered,
        questions: ordered.flatMap(fact =>
          (fact.quiz_questions || []).map(q => ({
            ...q,
            fact_id: fact.id,
            topic_name: fact.topic_name,
            category: fact.category,
            fact_text: fact.fact_text,
          }))
        ),
      }
    })
}

// Taken here (we have a score) or on another device (every fact is marked).
export const isTaken = (week, results) =>
  Boolean(results[week.key]) || week.facts.every(f => f.quizzed)

export async function markQuizzed(week) {
  const { error } = await supabase
    .from('facts')
    .update({ quizzed: true })
    .in('id', week.facts.map(f => f.id))
  if (error) console.error('Could not mark facts as quizzed:', error.message)
}

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
