import { useCallback, useEffect, useState } from 'react'
import { shortDay } from '../lib/dates'
import { useSaved } from '../lib/saved'
import { supabase } from '../lib/supabase'
import { Backdrop } from '../components/Drawings'
import FactCard from '../components/FactCard'
import Notice from '../components/Notice'

// One fact on its own page. Telegram messages link here.
export default function FactView({ id, onSaved }) {
  const [state, setState] = useState({ loading: true })

  const load = useCallback(() => {
    setState({ loading: true })
    supabase.from('facts').select('*').eq('id', id).maybeSingle()
      .then(({ data, error }) => setState({ fact: data, error: error?.message }))
  }, [id])
  useEffect(load, [load])

  const backdrop = <Backdrop ground="topics" />
  if (state.loading) return <>{backdrop}<Notice title="Getting your fact…" /></>
  if (state.error) return <>{backdrop}<Notice title="Couldn’t load this fact" onRetry={load}>{state.error}</Notice></>
  if (!state.fact) return <>{backdrop}<Notice title="That fact isn’t here">It may have been deleted.</Notice></>
  return <>{backdrop}<OneFact fact={state.fact} onSaved={onSaved} /></>
}

function OneFact({ fact, onSaved }) {
  const saving = useSaved(fact)
  const sent = new Date(fact.sent_at)

  return (
    <main className="page one-fact">
      <p className="home-date">
        {sent.toDateString() === new Date().toDateString() ? 'From today’s Telegram message' : `Sent ${sent.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`}
      </p>
      <ul><FactCard fact={fact} date={shortDay(fact.sent_at)} saving={saving} /></ul>
      <button className="btn large" onClick={saving.toggle}>{saving.saved ? 'Saved. Tap to remove' : 'Save this fact'}</button>
      <button className="btn-line link" onClick={onSaved}>See all saved facts</button>
    </main>
  )
}
