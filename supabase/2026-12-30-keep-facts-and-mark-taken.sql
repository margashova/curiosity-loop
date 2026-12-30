-- Two fixes to the original tables. Safe to run again.

begin;

-- 1. Removing a topic keeps its facts and quiz questions, so History stays whole.
--    Before, deleting a topic deleted everything that came from it.
alter table public.facts alter column topic_id drop not null;
alter table public.facts drop constraint if exists facts_topic_id_fkey;
alter table public.facts add constraint facts_topic_id_fkey
  foreign key (topic_id) references public.topics (id) on delete set null;

-- 2. The app can mark facts as taken, and change nothing else about them.
revoke update on public.facts from anon;
grant update (quizzed) on public.facts to anon;
drop policy if exists "app marks facts as taken" on public.facts;
create policy "app marks facts as taken" on public.facts
  for update to anon using (true) with check (true);

commit;
