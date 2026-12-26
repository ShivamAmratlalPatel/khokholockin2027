create table public.participant_auth_accounts (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  auth_user_id uuid not null,
  provider text not null default 'google' check (provider = 'google'),
  created_at timestamptz not null default now(),
  constraint participant_auth_accounts_auth_user_unique unique (auth_user_id),
  constraint participant_auth_accounts_participant_provider_unique unique (participant_id, provider)
);

create index participant_auth_accounts_participant_idx on public.participant_auth_accounts (participant_id);

revoke all on public.participant_auth_accounts from anon, authenticated;
grant all on public.participant_auth_accounts to service_role;
alter table public.participant_auth_accounts enable row level security;

comment on table public.participant_auth_accounts is 'Private participant-to-Google links. Server-only; auth_user_id is a verified Supabase Auth user UUID, not a foreign key to auth.users.';