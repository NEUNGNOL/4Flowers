create extension if not exists pgcrypto with schema extensions;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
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
  created_at timestamptz not null default now()
);

create table public.letters (
  id uuid primary key default extensions.gen_random_uuid(),
  sender_id uuid not null references public.profiles (id),
  receiver_id uuid not null references public.profiles (id),
  content text not null default '',
  photo_path text,
  youtube_id text,
  is_sealed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint letters_sender_receiver_unique unique (sender_id, receiver_id),
  constraint letters_sender_receiver_different check (sender_id <> receiver_id),
  constraint letters_sealed_requires_content check (
    not is_sealed or char_length(btrim(content)) > 0
  ),
  constraint letters_photo_path_not_blank check (
    photo_path is null or char_length(btrim(photo_path)) > 0
  )
);

create table public.letter_reads (
  letter_id uuid primary key references public.letters (id) on delete cascade,
  receiver_id uuid not null references public.profiles (id),
  opened_at timestamptz not null default now()
);

create table public.event_settings (
  id smallint primary key default 1 check (id = 1),
  event_name text not null check (char_length(btrim(event_name)) > 0),
  open_at timestamptz not null,
  intro_message text not null,
  is_maintenance boolean not null default false
);

insert into public.event_settings (
  id,
  event_name,
  open_at,
  intro_message,
  is_maintenance
) values (
  1,
  '4 Flowers 2026',
  '2026-12-31 22:00:00+09',
  '따뜻한 편지와 추억을 함께 나누는 공간입니다.',
  false
) on conflict (id) do nothing;

create or replace function public.get_event_open_at()
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select open_at
  from public.event_settings
  where id = 1;
$$;

create or replace function public.is_event_open()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select now() >= public.get_event_open_at();
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.enforce_profile_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and (select count(*) from public.profiles) >= 5 then
    raise exception '4 Flowers supports exactly five registered profiles';
  end;
  return new;
end;
$$;

create or replace function public.validate_letter()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.sender_id = new.receiver_id then
    raise exception 'A user cannot write a letter to themselves';
  end;

  if tg_op = 'UPDATE'
    and (
      old.id is distinct from new.id
      or old.created_at is distinct from new.created_at
      or old.sender_id is distinct from new.sender_id
      or old.receiver_id is distinct from new.receiver_id
    ) then
    raise exception 'id, created_at, sender_id and receiver_id cannot be changed';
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

create or replace function public.prevent_letter_change_after_open()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_event_open() then
    raise exception 'Letters cannot be changed after the event open time';
  end;
  if tg_op = 'DELETE' then
    return old;
  end;
  return new;
end;
$$;

create or replace function public.validate_letter_read()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  letter_receiver_id uuid;
  letter_is_sealed boolean;
begin
  select receiver_id, is_sealed
  into letter_receiver_id, letter_is_sealed
  from public.letters
  where id = new.letter_id;

  if not found
    or letter_receiver_id <> new.receiver_id
    or letter_receiver_id <> auth.uid()
    or not letter_is_sealed
    or not public.is_event_open() then
    raise exception 'Only the receiver can record a valid opened letter';
  end;

  new.opened_at := now();
  return new;
end;
$$;

create trigger profiles_limit
before insert on public.profiles
for each row execute function public.enforce_profile_limit();

create trigger letters_updated_at
before update on public.letters
for each row execute function public.set_updated_at();

create trigger letters_validate
before insert or update on public.letters
for each row execute function public.validate_letter();

create trigger letters_prevent_change_after_open
before update or delete on public.letters
for each row execute function public.prevent_letter_change_after_open();

create trigger letter_reads_validate
before insert on public.letter_reads
for each row execute function public.validate_letter_read();

revoke execute on function public.get_event_open_at() from public;
revoke execute on function public.is_event_open() from public;
revoke execute on function public.set_updated_at() from public;
revoke execute on function public.enforce_profile_limit() from public;
revoke execute on function public.validate_letter() from public;
revoke execute on function public.prevent_letter_change_after_open() from public;
revoke execute on function public.validate_letter_read() from public;

grant execute on function public.get_event_open_at() to authenticated;
grant execute on function public.is_event_open() to authenticated;

