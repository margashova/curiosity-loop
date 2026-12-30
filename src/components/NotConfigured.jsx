import { Backdrop } from './Drawings'

export default function NotConfigured() {
  return (
    <main className="notice">
      <Backdrop ground="topics" />
      <h1 className="display lg">Connect Supabase</h1>
      <p>Copy <code>.env.example</code> to <code>.env</code> and fill in <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>. Both are in Supabase under Project Settings → API.</p>
      <p>Then restart the dev server.</p>
    </main>
  )
}
