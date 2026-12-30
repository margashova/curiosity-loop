-- Saved facts, and the Telegram "Save" button. Safe to run again.
alter table public.facts add column if not exists saved_at timestamptz;
grant update (saved_at) on public.facts to anon;

-- Holds the Telegram webhook secret. Only the service key can read it.
create table if not exists public.bot_config (key text primary key, value text not null);
alter table public.bot_config enable row level security;
revoke all on public.bot_config from anon, authenticated;
grant all on public.bot_config to service_role;

notify pgrst, 'reload schema';
