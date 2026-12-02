-- Mindbuilding: run this once in Supabase → SQL Editor → New query → Run.
-- It creates three private tables. Row Level Security means each signed-in
-- person can only ever read or change their own rows.

-- 1. Every training session, from every device.
create table if not exists public.sessions (
  id           uuid primary key,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trainer      text not null,
  day          date not null,                      -- the local calendar day it was trained
  started_at   timestamptz not null,
  ended_at     timestamptz not null,
  duration_sec integer not null check (duration_sec >= 0),
  level        text,
  completed    boolean not null default true,
  meta         jsonb not null default '{}'::jsonb,
  device       text,
  created_at   timestamptz not null default now()
);
create index if not exists sessions_user_created on public.sessions (user_id, created_at);

-- 2. Your goals and settings.
create table if not exists public.settings (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null
);

-- 3. Each trainer's own saved data (levels, its settings), so it continues on any device.
create table if not exists public.trainer_state (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trainer    text not null,
  data       jsonb not null,
  updated_at timestamptz not null,
  primary key (user_id, trainer)
);

-- Row Level Security: only your own rows.
alter table public.sessions      enable row level security;
alter table public.settings      enable row level security;
alter table public.trainer_state enable row level security;

drop policy if exists "own rows" on public.sessions;
drop policy if exists "own rows" on public.settings;
drop policy if exists "own rows" on public.trainer_state;

create policy "own rows" on public.sessions      for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.settings      for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.trainer_state for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Let signed-in users reach these tables through the Data API (nobody else).
grant select, insert, update, delete on public.sessions      to authenticated;
grant select, insert, update, delete on public.settings      to authenticated;
grant select, insert, update, delete on public.trainer_state to authenticated;
revoke all on public.sessions, public.settings, public.trainer_state from anon;
