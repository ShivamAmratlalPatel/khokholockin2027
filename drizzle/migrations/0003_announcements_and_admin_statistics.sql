create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 1 and 2000),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

revoke all on public.announcements from anon, authenticated;
grant all on public.announcements to service_role;
alter table public.announcements enable row level security;

create index announcements_published_created_idx on public.announcements (published, created_at desc);

create trigger announcements_set_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();

create function public.admin_statistics()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'daily', coalesce((
      select jsonb_agg(to_jsonb(d) order by d.date)
      from (
        select
          activity_date as date,
          count(*) as submissions,
          sum(steps) as steps,
          sum(cardio_minutes) as cardio,
          sum(lifting_reps) as lifts
        from public.activities
        group by activity_date
      ) d
    ), '[]'::jsonb),
    'people_logged', (select count(distinct participant_id) from public.activities),
    'participants', (select count(*) from public.participants),
    'active_participants', (select count(*) from public.participants where active and approved)
  );
$$;

revoke execute on function public.admin_statistics() from public, anon, authenticated;
grant execute on function public.admin_statistics() to service_role;