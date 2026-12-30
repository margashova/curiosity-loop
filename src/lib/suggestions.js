// Picks the next idea: the one that shares most with topics you're into.
// Ideas you haven't seen come first, then ones from earlier visits.
export function pickIdea(ideas, topics, skip) {
  const owned = new Set(topics.map(t => t.name.toLowerCase()))
  const likes = new Set(topics.filter(t => !t.paused).map(t => t.name))
  const pool = ideas
    .filter(idea => !owned.has(idea.name.toLowerCase()) && !skip.includes(idea.id))
    .map(idea => ({ ...idea, because: (idea.because || []).filter(name => likes.has(name)) }))

  const unseen = pool.filter(idea => !idea.seen_at)
  const candidates = unseen.length ? unseen : pool
  const best = Math.max(...candidates.map(idea => idea.because.length))
  const top = candidates.filter(idea => idea.because.length === best)
  return top[Math.floor(Math.random() * top.length)] || null
}

export function reason(because) {
  if (!because.length) return 'Something a bit different'
  return `Because you like ${because.slice(0, 2).join(' and ')}`
}
