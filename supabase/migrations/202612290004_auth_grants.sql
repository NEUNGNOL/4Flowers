create table public.entry_grants (
  id uuid primary key default extensions.gen_random_uuid(),
  grant_token_hash text not null unique check (
    grant_token_hash ~ '^[0-9a-f]{64}$'
  ),
  selected_profile_id uuid references public.profiles (id),
  auth_uid uuid references auth.users (id),
  auth_session_id text,
  expires_at timestamptz not null,
  selected_at timestamptz,
  bound_at timestamptz,
  created_at timestamptz not null default now(),
  constraint entry_grants_auth_pair check (
    (auth_uid is null and auth_session_id is null and bound_at is null)
    or (
      auth_uid is not null
      and auth_session_id is not null
      and char_length(auth_session_id) > 0
      and bound_at is not null
    )
  ),
  constraint entry_grants_selection check (
    (selected_profile_id is null and selected_at is null)
    or (selected_profile_id is not null and selected_at is not null)
  )
);

create table public.entry_attempts (
  id uuid primary key default extensions.gen_random_uuid(),
  ip_hash text not null check (ip_hash ~ '^[0-9a-f]{64}$'),
  attempted_at timestamptz not null default now()
);

create index entry_grants_auth_session_idx
on public.entry_grants (auth_uid, auth_session_id, expires_at);

create index entry_attempts_ip_time_idx
on public.entry_attempts (ip_hash, attempted_at desc);

alter table public.entry_grants enable row level security;
alter table public.entry_attempts enable row level security;

create or replace function public.has_entry_grant()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.entry_grants
    where auth_uid = auth.uid()
      and auth_session_id = auth.jwt() ->> 'session_id'
      and selected_profile_id = auth.uid()
      and expires_at > now()
  );
$$;

create or replace function public.is_registered_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.has_entry_grant()
    and exists (
      select 1
      from public.profiles
      where id = auth.uid()
    );
$$;

revoke execute on function public.has_entry_grant() from public;
revoke execute on function public.is_registered_user() from public;

grant execute on function public.has_entry_grant() to authenticated;
grant execute on function public.is_registered_user() to authenticated;
