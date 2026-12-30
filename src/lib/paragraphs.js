const TARGET = 220

// Newer facts arrive already split. Older ones are one block, so group their sentences.
export function paragraphs(text) {
  const given = text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
  if (given.length > 1 || !Intl.Segmenter) return given

  const result = []
  let current = ''
  for (const { segment } of new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)) {
    current += segment
    if (current.length >= TARGET) {
      result.push(current.trim())
      current = ''
    }
  }
  if (current.trim()) result.push(current.trim())
  return result
}
