// Writes a title for every fact that has none. Run once: node backfill-titles.js
import dotenv from 'dotenv'
dotenv.config({ override: true })

import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@supabase/supabase-js'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)

const { data: facts, error } = await supabase
  .from('facts')
  .select('id, topic_name, fact_text')
  .is('title', null)

if (error) {
  console.error('✗ Failed:', error.message)
  process.exit(1)
}

for (const fact of facts) {
  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 60,
    system: 'Write a specific sentence-case headline of 3 to 8 words that says what this fact is about. Do not just repeat the topic name. Reply with the headline only: no quotes, no full stop.',
    messages: [{ role: 'user', content: `Topic: ${fact.topic_name}\n\n${fact.fact_text}` }],
  })
  const title = message.content[0].text.trim()
  const { error: updateError } = await supabase.from('facts').update({ title }).eq('id', fact.id)
  if (updateError) console.error(`✗ ${fact.id}: ${updateError.message}`)
  else console.log(`✓ ${title}`)
}
