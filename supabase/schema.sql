-- NABEEL ARCADE database. Paste ALL of this in Supabase > SQL Editor and press Run.
-- Safe to run more than once. If you already ran the old BSIT Flap schema, this still works
-- (the old "scores" table is simply not used any more; you may delete it).

-- ===== Players =====
create table if not exists public.players (
  player_id  uuid primary key,
  nickname   text not null check (char_length(nickname) between 3 and 16 and nickname ~ '^[A-Za-z0-9_ ]+$'),
  created_at timestamptz not null default now()
);
create unique index if not exists players_nickname_unique on public.players (lower(nickname));

-- ===== Games (one row per game in the arcade) =====
create table if not exists public.games (
  game_id   text primary key check (game_id ~ '^[a-z0-9-]{2,30}$'),
  title     text not null,
  max_score integer not null default 1000,   -- scores above this are rejected as impossible
  enabled   boolean not null default true,
  sort      integer not null default 0
);

-- ===== Every finished play (one row per play) =====
create table if not exists public.plays (
  submission_id uuid primary key,            -- a repeated upload cannot create a second row
  player_id     uuid not null references public.players(player_id) on delete cascade,
  game_id       text not null references public.games(game_id),
  difficulty    text not null check (difficulty in ('easy','normal','hard')),
  score         integer not null check (score >= 0),
  created_at    timestamptz not null default now()
);
create index if not exists plays_board_idx  on public.plays (game_id, difficulty, score desc);
create index if not exists plays_player_idx on public.plays (player_id, created_at desc);

-- ===== Achievements =====
-- rule examples:
--   {"type":"score","game":"dodge-boy","difficulty":"hard","min":50}   (game and difficulty are optional)
--   {"type":"plays","game":"bsit-flap","count":25}      plays of one game
--   {"type":"total_plays","count":100}                   plays of all games together
--   {"type":"games_tried","count":2}                     number of different games played
--   {"type":"rank","max":3}                              reach position 3 or better on any board
create table if not exists public.achievements (
  achievement_id text primary key check (achievement_id ~ '^[a-z0-9-]{2,40}$'),
  title       text not null,
  description text not null,
  icon        text not null default '*',
  rule        jsonb not null,
  sort        integer not null default 0
);
create table if not exists public.unlocked (
  player_id      uuid not null references public.players(player_id) on delete cascade,
  achievement_id text not null references public.achievements(achievement_id) on delete cascade,
  unlocked_at    timestamptz not null default now(),
  primary key (player_id, achievement_id)
);
create table if not exists public.game_progress (
  player_id uuid not null references public.players(player_id) on delete cascade,
  game_id text not null check (game_id = 'scrap-commandos'),
  progress jsonb not null default '{"version":1,"unlocked":0,"best":{"easy":0,"normal":0,"hard":0}}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (player_id, game_id)
);

-- ===== Lock every table: browsers can NOT read or write them directly =====
alter table public.players      enable row level security;
alter table public.games        enable row level security;
alter table public.plays        enable row level security;
alter table public.achievements enable row level security;
alter table public.unlocked     enable row level security;
alter table public.game_progress enable row level security;

-- ===== Views used by the Edge Function =====
-- Each player's best score on each board, with their position (ties share a position)
create or replace view public.board_best as
  select p.game_id, p.difficulty, p.player_id, pl.nickname, max(p.score) as best,
         rank() over (partition by p.game_id, p.difficulty order by max(p.score) desc) as pos
  from public.plays p join public.players pl using (player_id)
  group by p.game_id, p.difficulty, p.player_id, pl.nickname;

-- Small summary per player, game and difficulty
create or replace view public.player_stats as
  select player_id, game_id, difficulty, count(*) as plays, max(score) as best
  from public.plays group by player_id, game_id, difficulty;

-- ARCADE POINTS = position points on every board (1st = 10, 2nd = 9 ... 10th = 1) + 5 per achievement
create or replace view public.arcade_points as
  select t.player_id, t.nickname, t.board_points, t.ach_count, t.total,
         rank() over (order by t.total desc) as pos
  from (
    select pl.player_id, pl.nickname,
      coalesce((select sum(greatest(0, 11 - b.pos)) from public.board_best b where b.player_id = pl.player_id), 0)::int as board_points,
      (select count(*) from public.unlocked u where u.player_id = pl.player_id)::int as ach_count,
      (coalesce((select sum(greatest(0, 11 - b.pos)) from public.board_best b where b.player_id = pl.player_id), 0)
        + 5 * (select count(*) from public.unlocked u where u.player_id = pl.player_id))::int as total
    from public.players pl
  ) t;

revoke all on public.board_best, public.player_stats, public.arcade_points from anon, authenticated;
revoke all on public.players, public.games, public.plays, public.achievements, public.unlocked, public.game_progress from anon, authenticated;

-- ===== Let the SERVER (Edge Function) use the tables =====
-- New Supabase projects do not give the server role access automatically, so we do it here.
-- Only service_role (the server) gets access. Browsers (anon / authenticated) stay locked out.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;

-- ===== Starting data: the two games =====
insert into public.games (game_id, title, max_score, sort) values
  ('bsit-flap', 'BSIT Flap', 500, 1),
  ('dodge-boy', 'Dodge Boy', 3000, 2)
on conflict (game_id) do nothing;

-- ===== Starting achievements (you can edit or add rows later in Table Editor, no redeploy needed) =====
insert into public.achievements (achievement_id, title, description, icon, rule, sort) values
  ('first-play',   'First Steps',      'Finish your first game',                    '🎮', '{"type":"total_plays","count":1}', 1),
  ('regular',      'Regular',          'Play 25 games in total',                    '🔥', '{"type":"total_plays","count":25}', 2),
  ('addict',       'Arcade Addict',    'Play 100 games in total',                   '💯', '{"type":"total_plays","count":100}', 3),
  ('explorer',     'Explorer',         'Try 2 different games',                     '🧭', '{"type":"games_tried","count":2}', 4),
  ('flap-10',      'Flap Rookie',      'Score 10 in BSIT Flap',                     '🐤', '{"type":"score","game":"bsit-flap","min":10}', 10),
  ('flap-25',      'Flap Pro',         'Score 25 in BSIT Flap',                     '🦅', '{"type":"score","game":"bsit-flap","min":25}', 11),
  ('flap-50',      'Flap Legend',      'Score 50 in BSIT Flap',                     '👑', '{"type":"score","game":"bsit-flap","min":50}', 12),
  ('flap-hard',    'Hard Flapper',     'Score 15 in BSIT Flap on Hard',             '💪', '{"type":"score","game":"bsit-flap","difficulty":"hard","min":15}', 13),
  ('dodge-25',     'Dodger',           'Score 25 in Dodge Boy',                     '🏃', '{"type":"score","game":"dodge-boy","min":25}', 20),
  ('dodge-100',    'Night Owl',        'Score 100 in Dodge Boy',                    '🦉', '{"type":"score","game":"dodge-boy","min":100}', 21),
  ('dodge-250',    'Dodge Master',     'Score 250 in Dodge Boy',                    '🏆', '{"type":"score","game":"dodge-boy","min":250}', 22),
  ('dodge-hard',   'Hard Dodger',      'Score 60 in Dodge Boy on Hard',             '💪', '{"type":"score","game":"dodge-boy","difficulty":"hard","min":60}', 23),
  ('podium',       'On the Podium',    'Reach the top 3 on any leaderboard',        '🥉', '{"type":"rank","max":3}', 30),
  ('champion',     'Champion',         'Be number 1 on any leaderboard',            '🥇', '{"type":"rank","max":1}', 31)
on conflict (achievement_id) do nothing;
