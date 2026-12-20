create extension if not exists "pgcrypto";

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  role text not null default 'player' check (role in ('player', 'admin')),
  level int not null default 1,
  xp bigint not null default 0,
  best_wave int not null default 1,
  current_wave int not null default 1,
  seeds bigint not null default 500,
  gems bigint not null default 1200,
  crystals bigint not null default 0,
  ore bigint not null default 50,
  story_progress int not null default 0,
  raid_wins int not null default 0,
  speed3x_unlocked boolean not null default false,
  multi50_unlocked boolean not null default false,
  pity_mythic int not null default 0,
  team_power bigint not null default 0,
  last_idle_claim_at timestamptz not null default now(),
  last_online_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_players_best_wave on public.players (best_wave desc, team_power desc);
create index if not exists idx_players_last_online on public.players (last_online_at desc);

create table if not exists public.player_heroes (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  hero_id text not null,
  level int not null default 1,
  stars int not null default 1,
  party_slot int check (party_slot is null or (party_slot >= 0 and party_slot <= 3)),
  created_at timestamptz not null default now()
);

create index if not exists idx_player_heroes_player on public.player_heroes (player_id);

create table if not exists public.player_gear (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  gear_id text not null,
  slot text not null check (slot in ('weapon', 'armor', 'accessory', 'relic')),
  rarity text not null,
  level int not null default 1,
  quality int not null default 50,
  grade text not null default 'B' check (grade in ('X', 'S', 'A', 'B', 'C')),
  stats jsonb not null default '{}'::jsonb,
  equipped_hero_id uuid references public.player_heroes(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_player_gear_player on public.player_gear (player_id);
create index if not exists idx_player_gear_equipped on public.player_gear (equipped_hero_id);

create table if not exists public.banners (
  id text primary key,
  name text not null,
  active boolean not null default true,
  rates jsonb not null default '{}'::jsonb,
  pity_mythic int not null default 5000,
  featured_hero_ids text[] not null default '{}',
  cost_gems int not null default 100,
  updated_at timestamptz not null default now()
);

create table if not exists public.custom_heroes (
  id text primary key,
  data jsonb not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.redeem_codes (
  code text primary key,
  rewards jsonb not null default '{}'::jsonb,
  max_uses int not null default 100,
  uses int not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.code_redemptions (
  player_id uuid not null references public.players(id) on delete cascade,
  code text not null references public.redeem_codes(code) on delete cascade,
  redeemed_at timestamptz not null default now(),
  primary key (player_id, code)
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  message text not null,
  kind text not null default 'info',
  created_at timestamptz not null default now()
);

create index if not exists idx_announcements_created on public.announcements (created_at desc);

create table if not exists public.server_events (
  id text primary key,
  gems_mult numeric not null default 1,
  luck_mult numeric not null default 1,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

alter table public.players enable row level security;
alter table public.player_heroes enable row level security;
alter table public.player_gear enable row level security;
alter table public.banners enable row level security;
alter table public.custom_heroes enable row level security;
alter table public.redeem_codes enable row level security;
alter table public.code_redemptions enable row level security;
alter table public.announcements enable row level security;
alter table public.server_events enable row level security;

drop policy if exists "service_role_all_players" on public.players;
create policy "service_role_all_players" on public.players for all using (auth.role() = 'service_role') with check (auth.role() = 'service_role');

drop policy if exists "service_role_all_player_heroes" on public.player_heroes;
create policy "service_role_all_player_heroes" on public.player_heroes for all using (auth.role() = 'service_role') with check (auth.role() = 'service_role');

drop policy if exists "service_role_all_player_gear" on public.player_gear;
create policy "service_role_all_player_gear" on public.player_gear for all using (auth.role() = 'service_role') with check (auth.role() = 'service_role');

drop policy if exists "public_read_banners" on public.banners;
create policy "public_read_banners" on public.banners for select using (true);
drop policy if exists "service_role_all_banners" on public.banners;
create policy "service_role_all_banners" on public.banners for all using (auth.role() = 'service_role') with check (auth.role() = 'service_role');

drop policy if exists "public_read_custom_heroes" on public.custom_heroes;
create policy "public_read_custom_heroes" on public.custom_heroes for select using (true);
drop policy if exists "service_role_all_custom_heroes" on public.custom_heroes;
create policy "service_role_all_custom_heroes" on public.custom_heroes for all using (auth.role() = 'service_role') with check (auth.role() = 'service_role');

drop policy if exists "service_role_all_redeem_codes" on public.redeem_codes;
create policy "service_role_all_redeem_codes" on public.redeem_codes for all using (auth.role() = 'service_role') with check (auth.role() = 'service_role');

drop policy if exists "service_role_all_code_redemptions" on public.code_redemptions;
create policy "service_role_all_code_redemptions" on public.code_redemptions for all using (auth.role() = 'service_role') with check (auth.role() = 'service_role');

drop policy if exists "public_read_announcements" on public.announcements;
create policy "public_read_announcements" on public.announcements for select using (true);
drop policy if exists "service_role_all_announcements" on public.announcements;
create policy "service_role_all_announcements" on public.announcements for all using (auth.role() = 'service_role') with check (auth.role() = 'service_role');

drop policy if exists "public_read_server_events" on public.server_events;
create policy "public_read_server_events" on public.server_events for select using (true);
drop policy if exists "service_role_all_server_events" on public.server_events;
create policy "service_role_all_server_events" on public.server_events for all using (auth.role() = 'service_role') with check (auth.role() = 'service_role');

insert into public.banners (id, name, active, rates, pity_mythic, featured_hero_ids, cost_gems)
values (
  'standard-anime',
  'Anime Multiverse Banner',
  true,
  '{"common": 50, "uncommon": 28, "rare": 13, "epic": 6.5, "legend": 2.0, "mythic": 0.4, "secret": 0.08, "divine": 0.02}'::jsonb,
  5000,
  array['zero-two-haven', 'strelitzia-haven', 'gojo-haven', 'sukuna-haven', 'gear5-haven'],
  100
)
on conflict (id) do nothing;

insert into public.server_events (id, gems_mult, luck_mult, active)
values ('global', 1, 1, true)
on conflict (id) do nothing;

insert into public.redeem_codes (code, rewards, max_uses, uses, active)
values ('HAVENLAUNCH', '{"gems": 1500, "seeds": 1000, "crystals": 50}'::jsonb, 10000, 0, true)
on conflict (code) do nothing;

alter table public.players add column if not exists ore bigint not null default 50;
alter table public.players add column if not exists story_progress int not null default 0;
alter table public.players add column if not exists raid_wins int not null default 0;
alter table public.players add column if not exists last_idle_claim_at timestamptz not null default now();
alter table public.player_gear add column if not exists quality int not null default 50;
alter table public.player_gear add column if not exists grade text not null default 'B';
alter table public.player_gear drop constraint if exists player_gear_grade_check;
alter table public.player_gear add constraint player_gear_grade_check check (grade in ('X', 'S', 'A', 'B', 'C'));
