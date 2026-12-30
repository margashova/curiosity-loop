// Receives taps on the "Save" button under Telegram messages.
import { createClient } from 'npm:@supabase/supabase-js@2'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
// Optional. With it, Telegram also shows a short "Saved" notice.
const token = Deno.env.get('TELEGRAM_BOT_TOKEN')

Deno.serve(async req => {
  // Only Telegram knows the secret that telegram-webhook.js registered.
  const { data: config } = await db.from('bot_config').select('value').eq('key', 'telegram_secret').maybeSingle()
  if (!config || req.headers.get('x-telegram-bot-api-secret-token') !== config.value) {
    return new Response('Forbidden', { status: 403 })
  }

  const tap = (await req.json()).callback_query
  const id = tap?.data?.match(/^save:(\d+)$/)?.[1]
  if (!id || !tap.message) return new Response('ok')

  const { data: fact, error } = await db.from('facts').select('saved_at').eq('id', id).maybeSingle()
  if (error || !fact) return new Response('Fact not found', { status: error ? 500 : 200 })

  const saved = !fact.saved_at
  const { error: updateError } = await db.from('facts')
    .update({ saved_at: saved ? new Date().toISOString() : null }).eq('id', id)
  if (updateError) return new Response('Could not save', { status: 500 })

  const rows = tap.message.reply_markup?.inline_keyboard ?? []
  const relabel = {
    chat_id: tap.message.chat.id,
    message_id: tap.message.message_id,
    reply_markup: {
      inline_keyboard: rows.map((row: any[]) =>
        row.map(b => b.callback_data === tap.data ? { ...b, text: saved ? '✓ Saved' : '🔖 Save' } : b)),
    },
  }

  // Telegram runs one method from the reply itself, which needs no bot token.
  if (!token) return Response.json({ method: 'editMessageReplyMarkup', ...relabel })

  await fetch(`https://api.telegram.org/bot${token}/editMessageReplyMarkup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(relabel),
  })
  return Response.json({
    method: 'answerCallbackQuery',
    callback_query_id: tap.id,
    text: saved ? 'Saved to your library' : 'Removed from Saved',
  })
})
