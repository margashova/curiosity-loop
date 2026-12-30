-- Custom categories and "Surprise me" topic suggestions.
-- Run once in Supabase → SQL Editor. Safe to run again: nothing is overwritten.

begin;

-- 1. Categories: the folders on the Topics page.
--    topics.category and facts.category keep storing the id as plain text.
create table if not exists public.categories (
  id         text primary key check (char_length(id) between 1 and 40),
  label      text not null check (char_length(label) between 1 and 16),
  color      text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now()
);

insert into public.categories (id, label, color, created_at) values
  ('wine',    'Wine',    '#F9CDC3', '2026-05-01 00:00:01+00'),
  ('design',  'Design',  '#E0D8F3', '2026-05-01 00:00:02+00'),
  ('science', 'Science', '#D3E7C6', '2026-05-01 00:00:03+00'),
  ('culture', 'Culture', '#CBE1F3', '2026-05-01 00:00:04+00')
on conflict (id) do nothing;

-- If topics or facts only allow the four original categories, lift that rule.
do $$
declare c record;
begin
  for c in
    select con.conrelid::regclass as tbl, con.conname
    from pg_constraint con
    join pg_attribute a on a.attrelid = con.conrelid and a.attnum = any (con.conkey)
    where con.contype = 'c'
      and a.attname = 'category'
      and con.conrelid in ('public.topics'::regclass, 'public.facts'::regclass)
  loop
    execute format('alter table %s drop constraint %I', c.tbl, c.conname);
  end loop;
end $$;

-- 2. Topic suggestions: written by the daily job, read by the app.
create table if not exists public.topic_suggestions (
  id         bigint generated always as identity primary key,
  name       text not null,
  category   text not null,
  tease      text not null,
  because    text[] not null default '{}',  -- names of the topics it was picked from
  seen_at    timestamptz,                   -- shown in the app
  added_at   timestamptz,                   -- turned into a topic
  created_at timestamptz not null default now()
);

create unique index if not exists topic_suggestions_name_key
  on public.topic_suggestions (lower(name));

-- 3. Access. The app signs in with the public anon key, so it gets only what it uses.
--    The daily job uses the service key, which these rules don't apply to.
alter table public.categories enable row level security;
alter table public.topic_suggestions enable row level security;

revoke all on public.categories, public.topic_suggestions from anon, authenticated;
grant select, insert, delete on public.categories to anon;
grant select on public.topic_suggestions to anon;
grant update (seen_at, added_at) on public.topic_suggestions to anon;
grant all on public.categories, public.topic_suggestions to service_role;

drop policy if exists "app reads categories" on public.categories;
drop policy if exists "app adds categories" on public.categories;
drop policy if exists "app removes categories" on public.categories;
create policy "app reads categories"   on public.categories for select to anon using (true);
create policy "app adds categories"    on public.categories for insert to anon with check (true);
create policy "app removes categories" on public.categories for delete to anon using (true);

drop policy if exists "app reads suggestions" on public.topic_suggestions;
drop policy if exists "app marks suggestions" on public.topic_suggestions;
create policy "app reads suggestions" on public.topic_suggestions for select to anon using (true);
create policy "app marks suggestions" on public.topic_suggestions for update to anon using (true) with check (true);

commit;

-- Let the API pick up the new tables straight away.
notify pgrst, 'reload schema';
