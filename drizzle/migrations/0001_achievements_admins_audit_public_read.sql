create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

create trigger activities_set_updated_at before update on public.activities
  for each row execute function public.set_updated_at();
create trigger participant_secrets_set_updated_at before update on public.participant_secrets
  for each row execute function public.set_updated_at();

alter table public.participants add column approved boolean not null default false;
update public.participants set approved = true;

create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text not null,
  badge_group text not null check (badge_group in ('first', 'streak', 'daily', 'cumulative', 'champion')),
  icon text not null,
  target integer not null check (target > 0),
  sort_order integer not null check (sort_order > 0),
  created_at timestamptz not null default now()
);
grant select on public.achievements to anon, authenticated;
grant all on public.achievements to service_role;
alter table public.achievements enable row level security;
create policy "Anyone can read the achievement catalogue" on public.achievements
  for select to anon, authenticated using (true);

create table public.participant_achievements (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  earned_on date not null,
  awarded_at timestamptz not null default now(),
  constraint participant_achievements_one_each unique (participant_id, achievement_id)
);
create index participant_achievements_achievement_id_idx on public.participant_achievements (achievement_id);
grant select (participant_id, achievement_id, earned_on) on public.participant_achievements to anon, authenticated;
grant all on public.participant_achievements to service_role;
alter table public.participant_achievements enable row level security;

create table public.admin_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique check (username = lower(username) and char_length(username) between 3 and 40),
  password_hash text not null,
  session_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
revoke all on public.admin_users from anon, authenticated;
grant all on public.admin_users to service_role;
alter table public.admin_users enable row level security;
create trigger admin_users_set_updated_at before update on public.admin_users
  for each row execute function public.set_updated_at();

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.admin_users(id) on delete set null,
  admin_username text not null,
  action text not null,
  target_type text not null,
  target_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index audit_logs_admin_id_idx on public.audit_logs (admin_id);
revoke all on public.audit_logs from anon, authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;

-- Public read: approved, active participants only, and only the safe columns.
grant select (id, name, club, approved, active) on public.participants to anon, authenticated;
create policy "Anyone can read approved participants" on public.participants
  for select to anon, authenticated using (approved and active);

grant select (participant_id, activity_date, steps, cardio_minutes, lifting_reps) on public.activities to anon, authenticated;
create policy "Anyone can read results of approved participants" on public.activities
  for select to anon, authenticated
  using (participant_id in (select id from public.participants where approved and active));

create policy "Anyone can read badges of approved participants" on public.participant_achievements
  for select to anon, authenticated
  using (participant_id in (select id from public.participants where approved and active));

insert into public.achievements (code, name, description, badge_group, icon, target, sort_order) values
  ('first-log', 'Off the Mark', 'Log your first day', 'first', 'flag', 1, 1),
  ('all-rounder', 'All-Rounder', 'Log steps, cardio and weights on one day', 'first', 'layers', 1, 2),
  ('streak-3', 'Hat-trick', 'Log 3 days in a row', 'streak', 'flame', 3, 3),
  ('streak-7', 'Week Locked', 'Log 7 days in a row', 'streak', 'flame', 7, 4),
  ('streak-14', 'Fortnight Force', 'Log 14 days in a row', 'streak', 'flame', 14, 5),
  ('streak-21', 'Three-Week Wall', 'Log 21 days in a row', 'streak', 'flame', 21, 6),
  ('full-month', 'Full Lock In', 'Log all 31 days', 'streak', 'calendar', 31, 7),
  ('steps-10k-day', '10K Day', '10,000 steps in a single day', 'daily', 'footprints', 10000, 8),
  ('steps-20k-day', '20K Day', '20,000 steps in a single day', 'daily', 'rocket', 20000, 9),
  ('cardio-60-day', 'Hour of Power', '60 cardio minutes in a single day', 'daily', 'heart', 60, 10),
  ('lifts-500-day', '500 Club', '500 reps in a single day', 'daily', 'dumbbell', 500, 11),
  ('day-win', 'Top Step', 'Win a category for a day', 'daily', 'crown', 1, 12),
  ('triple', 'Triple Threat', 'Score in all three categories on one day', 'daily', 'zap', 1, 13),
  ('wins-5', 'Serial Winner', 'Win 5 daily categories', 'cumulative', 'crown', 5, 14),
  ('podiums-10', 'Podium Regular', 'Finish top three 10 times', 'cumulative', 'medal', 10, 15),
  ('steps-100k', '100K Club', '100,000 steps in total', 'cumulative', 'footprints', 100000, 16),
  ('steps-300k', 'Road Warrior', '300,000 steps in total', 'cumulative', 'footprints', 300000, 17),
  ('cardio-500', 'Engine Room', '500 cardio minutes in total', 'cumulative', 'heart', 500, 18),
  ('cardio-1500', 'Iron Lungs', '1,500 cardio minutes in total', 'cumulative', 'heart', 1500, 19),
  ('lifts-2500', 'Rep Machine', '2,500 reps in total', 'cumulative', 'dumbbell', 2500, 20),
  ('lifts-7500', 'Heavy Metal', '7,500 reps in total', 'cumulative', 'dumbbell', 7500, 21),
  ('points-100', 'Century', 'Reach 100 points', 'cumulative', 'star', 100, 22),
  ('points-250', 'Quarter Thousand', 'Reach 250 points', 'cumulative', 'star', 250, 23),
  ('points-500', 'Half Thousand', 'Reach 500 points', 'cumulative', 'star', 500, 24),
  ('champion-overall', 'Lock In Champion', 'Finish 1st overall', 'champion', 'trophy', 1, 25),
  ('podium-overall', 'Final Podium', 'Finish in the overall top three', 'champion', 'medal', 1, 26),
  ('champion-steps', 'Steps Champion', 'Finish 1st in steps', 'champion', 'footprints', 1, 27),
  ('champion-cardio', 'Cardio Champion', 'Finish 1st in cardio', 'champion', 'heart', 1, 28),
  ('champion-lifts', 'Weightlifting Champion', 'Finish 1st in weightlifting', 'champion', 'dumbbell', 1, 29);