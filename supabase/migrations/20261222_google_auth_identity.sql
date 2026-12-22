-- Nabeel Arcade: Google-account identity migration.
-- Run once in Supabase SQL Editor AFTER deploying the matching arcade-api function.
-- Existing player rows and scores are preserved; they remain unclaimed until manually verified.
alter table public.players
  add column if not exists auth_user_id uuid references auth.users(id) on delete set null;

create unique index if not exists players_auth_user_id_unique
  on public.players(auth_user_id)
  where auth_user_id is not null;

comment on column public.players.auth_user_id is
  'Verified Supabase Auth user ID. One Google-authenticated account maps to one Arcade player.';
