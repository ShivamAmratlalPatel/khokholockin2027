create table public.participants (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  club text not null check (club in ('MCR', 'LEI')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
revoke all on public.participants from anon, authenticated;
grant all on public.participants to service_role;
alter table public.participants enable row level security;

create table public.participant_secrets (
  participant_id uuid primary key references public.participants(id) on delete cascade,
  passcode_hash text not null,
  must_change boolean not null default true,
  session_version integer not null default 1,
  updated_at timestamptz not null default now()
);
revoke all on public.participant_secrets from anon, authenticated;
grant all on public.participant_secrets to service_role;
alter table public.participant_secrets enable row level security;

create table public.sign_in_attempts (
  key text primary key,
  attempts int not null,
  window_start timestamptz not null default now()
);
alter table public.sign_in_attempts enable row level security;
revoke all on public.sign_in_attempts from anon, authenticated;
grant all on public.sign_in_attempts to service_role;

create function public.take_sign_in_attempt(_key text, _limit int, _window interval)
returns boolean
language sql
set search_path = ''
as $$
  insert into public.sign_in_attempts as a (key, attempts) values (_key, 1)
  on conflict (key) do update set
    attempts = case when a.window_start < now() - _window then 1 else a.attempts + 1 end,
    window_start = case when a.window_start < now() - _window then now() else a.window_start end
  returning a.attempts <= _limit;
$$;
revoke execute on function public.take_sign_in_attempt from public, anon, authenticated;
grant execute on function public.take_sign_in_attempt to service_role;

create function public.return_sign_in_attempt(_key text)
returns void
language sql
set search_path = ''
as $$
  update public.sign_in_attempts set attempts = greatest(attempts - 1, 0) where key = _key;
$$;
revoke execute on function public.return_sign_in_attempt from public, anon, authenticated;
grant execute on function public.return_sign_in_attempt to service_role;

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  activity_date date not null check (activity_date between date '2027-01-01' and date '2027-01-31'),
  steps integer not null default 0 check (steps between 0 and 100000),
  cardio_minutes integer not null default 0 check (cardio_minutes between 0 and 720),
  lifting_reps integer not null default 0 check (lifting_reps between 0 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activities_one_per_person_per_day unique (participant_id, activity_date)
);
create index activities_activity_date_idx on public.activities (activity_date);
revoke all on public.activities from anon, authenticated;
grant all on public.activities to service_role;
alter table public.activities enable row level security;

insert into public.participants (name, club) values
  ('Aarav Mehta', 'MCR'), ('Priya Desai', 'LEI'), ('Callum Hughes', 'MCR'),
  ('Sana Iqbal', 'LEI'), ('Rohan Kulkarni', 'MCR'), ('Maya Thompson', 'LEI'),
  ('Dev Patel', 'MCR'), ('Amara Okafor', 'LEI'), ('Ethan Williams', 'MCR'),
  ('Nisha Sharma', 'LEI'), ('Oliver Brown', 'MCR'), ('Zara Ahmed', 'LEI'),
  ('Arjun Singh', 'MCR'), ('Freya Wilson', 'LEI'), ('Kabir Shah', 'MCR'),
  ('Imogen Clarke', 'LEI'), ('Vihaan Joshi', 'MCR'), ('Jessica Taylor', 'LEI'),
  ('Aditya Rao', 'MCR'), ('Chloe Evans', 'LEI'), ('Reece Morgan', 'MCR'),
  ('Ananya Reddy', 'LEI'), ('Harry Foster', 'MCR'), ('Leila Hussein', 'LEI'),
  ('Dylan Price', 'MCR'), ('Meera Nair', 'LEI'), ('Joshua Bennett', 'MCR'),
  ('Sofia Khan', 'LEI'), ('Ryan Cooper', 'MCR'), ('Ishaan Verma', 'LEI'),
  ('Georgia Hall', 'MCR'), ('Neel Chaudhary', 'LEI'), ('Lucy Ward', 'MCR'),
  ('Arnav Kapoor', 'LEI'), ('Bethany Reed', 'MCR'), ('Kian Malhotra', 'LEI'),
  ('Samuel Turner', 'MCR'), ('Tara Menon', 'LEI');