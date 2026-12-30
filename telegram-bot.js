import dotenv from 'dotenv'
dotenv.config({ override: true })

import { run } from './generate-daily-fact.js'
import { topUpSuggestions } from './suggest-topics.js'

const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, QUIZ_URL } = process.env

if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
  console.error('✗ Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID')
  process.exit(1)
}

// "Save" is handled by the telegram-save function. The link opens the fact on the site.
function buttons(factId) {
  const row = [{ text: '🔖 Save', callback_data: `save:${factId}` }]
  if (QUIZ_URL) {
    const link = new URL(QUIZ_URL)
    link.searchParams.set('fact', factId)
    row.push({ text: 'Read on site ↗', url: link.href })
  }
  return { inline_keyboard: [row] }
}

async function sendTelegramMessage(text, replyMarkup) {
  const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text, parse_mode: 'HTML', reply_markup: replyMarkup }),
  })
  const data = await res.json()
  if (!data.ok) throw new Error(`Telegram API error: ${data.description}`)
  return data
}

function formatMessage(topicName, title, factText) {
  const isSunday = new Date().getDay() === 0
  const quizLine = isSunday && QUIZ_URL
    ? `\n─\nSunday: take this week's quiz → ${QUIZ_URL}`
    : ''

  const heading = title ? `${topicName}: ${title}` : topicName

  return `📖 <b>${heading}</b>\n\n${factText}${quizLine}`
}

run()
  .then(async ({ topicName, title, factText, factId }) => {
    const text = formatMessage(topicName, title, factText)
    await sendTelegramMessage(text, buttons(factId))
    console.log('✓ Fact generated and sent to Telegram')
    console.log(`  Topic: ${topicName}`)

    // The message is out by now, so a problem here must not fail the job.
    try {
      const count = await topUpSuggestions()
      if (count) console.log(`✓ Added ${count} topic suggestions`)
    } catch (err) {
      console.warn('! Topic suggestions skipped:', err.message)
    }
  })
  .catch(err => {
    console.error('✗ Failed:', err.message)
    process.exit(1)
  })
