create table public.participant_slots (
  id uuid primary key default extensions.gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 50),
  birthday text not null check (
    birthday ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'
  ),
  flower_name text not null check (char_length(btrim(flower_name)) between 1 and 50),
  flower_meaning text not null check (char_length(btrim(flower_meaning)) between 1 and 200),
  theme_color text not null check (
    theme_color ~ '^#[0-9A-Fa-f]{6}$'
  ),
  flower_asset text not null check (char_length(btrim(flower_asset)) > 0),
  claimed_by uuid unique references auth.users (id) on delete restrict,
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint participant_slots_claim_pair check (
    (claimed_by is null and claimed_at is null)
    or (claimed_by is not null and claimed_at is not null)
  )
);

create table public.participant_invites (
  slot_id uuid primary key references public.participant_slots (id) on delete cascade,
  code_hash text not null,
  created_at timestamptz not null default now()
);

create table public.participant_registration_attempts (
  id uuid primary key default extensions.gen_random_uuid(),
  auth_uid uuid not null references auth.users (id) on delete cascade,
  attempted_at timestamptz not null default now(),
  is_success boolean not null default false
);

create index participant_registration_attempts_uid_time_idx
on public.participant_registration_attempts (auth_uid, attempted_at desc);

alter table public.participant_slots enable row level security;
alter table public.participant_invites enable row level security;
alter table public.participant_registration_attempts enable row level security;

create or replace function public.enforce_participant_slot_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and (select count(*) from public.participant_slots) >= 5 then
    raise exception '4 Flowers supports exactly five participant slots';
  end;
  return new;
end;
$$;

create trigger participant_slots_limit
before insert on public.participant_slots
for each row execute function public.enforce_participant_slot_limit();

alter table public.letters
add column if not exists receiver_slot_id uuid
references public.participant_slots (id);

alter table public.letters
alter column receiver_id drop not null;

alter table public.letters
drop constraint if exists letters_receiver_target_unique;

alter table public.letters
add constraint letters_receiver_target_check
check (
  (receiver_id is not null and receiver_slot_id is null)
  or (receiver_id is null and receiver_slot_id is not null)
);

alter table public.letters
drop constraint if exists letters_sender_receiver_slot_unique;

alter table public.letters
add constraint letters_sender_receiver_slot_unique
unique (sender_id, receiver_slot_id);

create or replace function public.validate_letter()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.sender_id = new.receiver_id then
    raise exception 'A user cannot write a letter to themselves';
  end;

  if new.receiver_slot_id is not null
    and exists (
      select 1
      from public.participant_slots
      where id = new.receiver_slot_id
        and claimed_by = new.sender_id
    ) then
    raise exception 'A user cannot write a letter to themselves';
  end;

  if tg_op = 'UPDATE'
    and (
      old.id is distinct from new.id
      or old.created_at is distinct from new.created_at
      or old.sender_id is distinct from new.sender_id
      or old.receiver_id is distinct from new.receiver_id
      or old.receiver_slot_id is distinct from new.receiver_slot_id
    ) then
    raise exception 'letter recipient identity and immutable fields cannot be changed';
  end;

  if new.photo_path is not null then
    if split_part(new.photo_path, '/', 1) <> new.sender_id::text
      or split_part(new.photo_path, '/', 2) <> new.id::text
      or split_part(new.photo_path, '/', 3) = ''
      or split_part(new.photo_path, '/', 4) <> '' then
      raise exception 'photo_path must be sender_id/letter_id/filename';
    end;
  end;

  return new;
end;
$$;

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

create or replace function public.get_registration_status()
returns table (
  slot_id uuid,
  name text,
  claimed boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select id, name, claimed_by is not null
  from public.participant_slots
  where exists (
    select 1
    from public.entry_grants
    where auth_uid = auth.uid()
      and auth_session_id = auth.jwt() ->> 'session_id'
      and expires_at > now()
  )
  order by created_at, name;
$$;

create or replace function public.claim_participant_slot(
  p_grant_token_hash text,
  p_slot_id uuid,
  p_invite_code text,
  p_auth_uid uuid,
  p_session_id text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  grant_exists boolean;
  slot_row public.participant_slots%rowtype;
  invite_row public.participant_invites%rowtype;
  attempt_count integer;
begin
  if p_auth_uid is distinct from auth.uid()
    or p_session_id is distinct from (auth.jwt() ->> 'session_id') then
    raise exception 'invalid auth session';
  end;

  select exists (
    select 1
    from public.entry_grants
    where grant_token_hash = p_grant_token_hash
      and auth_uid = p_auth_uid
      and auth_session_id = p_session_id
      and expires_at > now()
  ) into grant_exists;

  if not grant_exists then
    raise exception 'invalid entry grant';
  end;

  perform pg_advisory_xact_lock(hashtextextended(p_auth_uid::text, 0));

  select count(*)
  into attempt_count
  from public.participant_registration_attempts
  where auth_uid = p_auth_uid
    and not is_success
    and attempted_at >= now() - interval '10 minutes';

  if attempt_count >= 5 then
    raise exception 'too many registration attempts';
  end;

  select *
  into slot_row
  from public.participant_slots
  where id = p_slot_id
  for update;

  if not found or slot_row.claimed_by is not null then
    raise exception 'slot unavailable';
  end;

  select *
  into invite_row
  from public.participant_invites
  where slot_id = p_slot_id;

  if not found
    or p_invite_code is null
    or octet_length(p_invite_code) not between 1 and 72
    or extensions.crypt(p_invite_code, invite_row.code_hash) is distinct from invite_row.code_hash then
    insert into public.participant_registration_attempts (
      auth_uid,
      is_success
    ) values (p_auth_uid, false);
    return null;
  end;

  if exists (
    select 1
    from public.participant_slots
    where claimed_by = p_auth_uid
  ) then
    raise exception 'auth account already registered';
  end;

  insert into public.profiles (
    id,
    name,
    birthday,
    flower_name,
    flower_meaning,
    theme_color,
    flower_asset
  ) values (
    p_auth_uid,
    slot_row.name,
    slot_row.birthday,
    slot_row.flower_name,
    slot_row.flower_meaning,
    slot_row.theme_color,
    slot_row.flower_asset
  );

  update public.participant_slots
  set
    claimed_by = p_auth_uid,
    claimed_at = now()
  where id = p_slot_id;

  update public.entry_grants
  set
    selected_profile_id = p_auth_uid,
    selected_at = now()
  where grant_token_hash = p_grant_token_hash
    and auth_uid = p_auth_uid
    and auth_session_id = p_session_id;

  insert into public.participant_registration_attempts (
    auth_uid,
    is_success
  ) values (p_auth_uid, true);

  delete from public.participant_invites
  where slot_id = p_slot_id;

  return p_auth_uid;
end;
$$;

drop policy if exists "registered users can read allowed letters" on public.letters;

drop policy if exists "registered sender can create draft or sealed letter" on public.letters;

create policy "registered sender can create draft or sealed letter"
on public.letters
for insert
to authenticated
with check (
  public.is_registered_user()
  and sender_id = auth.uid()
  and (
    (receiver_id is not null and receiver_id <> sender_id)
    or receiver_slot_id is not null
  )
  and not public.is_event_open()
);

create policy "registered users can read allowed letters"
on public.letters
for select
to authenticated
using (
  public.is_registered_user()
  and (
    sender_id = auth.uid()
    or (
      (
        receiver_id = auth.uid()
        or (
          receiver_slot_id is not null
          and exists (
            select 1
            from public.participant_slots
            where id = receiver_slot_id
              and claimed_by = auth.uid()
          )
        )
      )
      and photo_path = object_name
      and is_sealed
      and public.is_event_open()
    )
  )
);

drop policy if exists "letter photos allowed read" on storage.objects;

create policy "letter photos allowed read"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'letter-photos'
  and public.can_read_letter_photo(name)
);

create or replace function public.can_read_letter_photo(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.is_registered_user()
    and split_part(object_name, '/', 2) <> ''
    and split_part(object_name, '/', 3) <> ''
    and split_part(object_name, '/', 4) = ''
    and exists (
      select 1
      from public.letters
      where id::text = split_part(object_name, '/', 2)
        and sender_id::text = split_part(object_name, '/', 1)
        and (
          sender_id = auth.uid()
          or (
            (
              receiver_id = auth.uid()
              or (
                receiver_slot_id is not null
                and exists (
                  select 1
                  from public.participant_slots
                  where id = receiver_slot_id
                    and claimed_by = auth.uid()
                )
              )
            )
            and is_sealed
            and public.is_event_open()
          )
        )
    );
$$;

revoke execute on function public.get_registration_status() from public;
revoke execute on function public.claim_participant_slot(text, uuid, text, uuid, text) from public;

grant execute on function public.get_registration_status() to authenticated;
grant execute on function public.claim_participant_slot(text, uuid, text, uuid, text) to authenticated;

revoke all on public.participant_slots, public.participant_invites,
  public.participant_registration_attempts
from public, anon, authenticated;

grant select on public.participant_slots to authenticated;

create policy "registered participants see roster"
on public.participant_slots
for select
to authenticated
using (public.is_registered_user());

create or replace function public.can_read_letter(target_letter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_registered_user()
    and public.is_event_open()
    and exists (
      select 1
      from public.letters l
      left join public.participant_slots s
        on s.id = l.receiver_slot_id
      where l.id = target_letter_id
        and l.is_sealed
        and coalesce(l.receiver_id, s.claimed_by) = auth.uid()
    );
$$;

create or replace function public.validate_letter_read()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.receiver_id is distinct from auth.uid()
    or not public.can_read_letter(new.letter_id) then
    raise exception 'Not an opened letter for this recipient';
  end;

  new.opened_at := now();
  return new;
end;
$$;

