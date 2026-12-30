import dotenv from 'dotenv'
dotenv.config({ override: true })

import { fileURLToPath } from 'node:url'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@supabase/supabase-js'

const LOW_WATER = 6   // top up when fewer unseen ideas than this are left
const BATCH = 12

const SYSTEM_PROMPT = `You suggest new topics for a personal learning app that sends one short fact a day.
You get the reader's current topics and the names already suggested.

Rules:
1. Suggest things adjacent to what they like: a neighbouring craft, person, place, phenomenon or story. Be specific ("Japanese joinery", not "Woodworking").
2. Never repeat a current topic or an earlier suggestion, or a near-duplicate of one.
3. A topic must be rich enough for many different facts over months.
4. "name" is 1-3 words. "tease" is one plain, concrete, true sentence under 90 characters that makes them want to know more.
5. "because" lists the 1-2 current topics it follows from, copied exactly.
6. Spread the suggestions across the categories.`

// Keeps a small stock of "Surprise me" ideas for the app. Returns how many were added.
export async function topUpSuggestions() {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)

  const fetchRows = async (table, columns) => {
    const { data, error } = await supabase.from(table).select(columns)
    if (error) throw new Error(`Failed to fetch ${table}: ${error.message}`)
    return data
  }

  const suggestions = await fetchRows('topic_suggestions', 'name, category, seen_at, added_at')
  const topics = await fetchRows('topics', 'name, category, paused')
  const categories = await fetchRows('categories', 'id, label')

  // Count only what the app will show: not already a topic, and its folder still exists.
  const owned = new Set(topics.map(t => t.name.toLowerCase()))
  const folders = new Set(categories.map(c => c.id))
  const stock = suggestions.filter(s =>
    !s.seen_at && !s.added_at && folders.has(s.category) && !owned.has(s.name.toLowerCase()))
  if (stock.length >= LOW_WATER) return 0

  const liked = topics.filter(t => !t.paused)
  if (!liked.length || !categories.length) return 0

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4000,
    system: SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: [
        `Current topics:\n${liked.map(t => `- ${t.name} (${t.category})`).join('\n')}`,
        `Paused topics, don't suggest these or build on them:\n${topics.filter(t => t.paused).map(t => `- ${t.name}`).join('\n') || 'none'}`,
        `Already suggested:\n${suggestions.map(s => `- ${s.name}`).join('\n') || 'none'}`,
        `Suggest ${BATCH} new topics.`,
      ].join('\n\n'),
    }],
    output_config: {
      format: {
        type: 'json_schema',
        schema: {
          type: 'object',
          properties: {
            suggestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  category: { type: 'string', enum: categories.map(c => c.id) },
                  tease: { type: 'string' },
                  because: { type: 'array', items: { type: 'string', enum: liked.map(t => t.name) } },
                },
                required: ['name', 'category', 'tease', 'because'],
                additionalProperties: false,
              },
            },
          },
          required: ['suggestions'],
          additionalProperties: false,
        },
      },
    },
  })

  if (message.stop_reason !== 'end_turn') throw new Error(`Claude stopped early: ${message.stop_reason}`)
  const { suggestions: ideas } = JSON.parse(message.content.find(block => block.type === 'text').text)

  const taken = new Set([...topics, ...suggestions].map(row => row.name.toLowerCase()))
  const rows = []
  for (const { name, category, tease, because } of ideas) {
    const key = name.trim().toLowerCase()
    if (!key || taken.has(key)) continue
    taken.add(key)
    rows.push({ name: name.trim(), category, tease, because })
  }
  if (!rows.length) return 0

  const { error } = await supabase.from('topic_suggestions').insert(rows)
  if (error) throw new Error(`Failed to save suggestions: ${error.message}`)
  return rows.length
}

// Run directly if called as main module
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  topUpSuggestions()
    .then(count => console.log(count ? `✓ Added ${count} topic suggestions` : '✓ Enough suggestions in stock'))
    .catch(err => {
      console.error('✗ Failed:', err.message)
      process.exit(1)
    })
}
