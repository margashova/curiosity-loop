-- A short headline for each fact. Safe to run again.
alter table public.facts add column if not exists title text;

notify pgrst, 'reload schema';
