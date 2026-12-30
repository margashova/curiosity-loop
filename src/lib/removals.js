// A topic is only deleted once Undo is gone. Until then its id is noted in this
// browser, so closing or reloading the page can't bring the topic back.
import { supabase, isConfigured } from './supabase'

const KEY = 'pending_removals'
let inFlight = Promise.resolve()

function read() {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(ids) ? ids : []
  } catch {
    return []
  }
}

function write(ids) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids))
  } catch {
    // Storage is full or blocked. The delete still runs when Undo is gone.
  }
}

export const forgetRemoval = id => write(read().filter(other => other !== id))
export const holdRemoval = id => write([...read().filter(other => other !== id), id])

export function commitDelete(id) {
  const request = supabase.from('topics').delete().eq('id', id).then(result => {
    if (!result.error) forgetRemoval(id)
    return result
  })
  inFlight = Promise.all([inFlight, request])
  return request
}

// For a page that's closing: a keepalive request outlives it. The id stays
// noted, so the next visit tries again if this one didn't get through.
export function deleteOnExit(id) {
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/topics?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    keepalive: true,
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  }).catch(() => {})
}

// Finishes removals an earlier page didn't, and waits for any still running.
export async function finishRemovals() {
  if (!isConfigured) return
  await inFlight
  await Promise.all(read().map(commitDelete))
}
