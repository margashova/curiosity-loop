// Tells Telegram where to send button taps. Run once: node telegram-webhook.js
import dotenv from 'dotenv'
dotenv.config({ override: true })

import { createHash } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const { TELEGRAM_BOT_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_KEY } = process.env
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
const secret = createHash('sha256').update(`webhook:${TELEGRAM_BOT_TOKEN}`).digest('hex')

const { error } = await supabase.from('bot_config').upsert({ key: 'telegram_secret', value: secret })
if (error) {
  console.error('✗ Failed:', error.message)
  process.exit(1)
}

const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    url: `${SUPABASE_URL}/functions/v1/telegram-save`,
    secret_token: secret,
    allowed_updates: ['callback_query'],
  }),
})
const data = await res.json()
console.log(data.ok ? '✓ Webhook set' : `✗ ${data.description}`)
process.exit(data.ok ? 0 : 1)
