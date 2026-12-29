revoke all on public.profiles, public.letters, public.letter_reads,
  public.event_settings, public.entry_grants, public.entry_attempts
from public, anon, authenticated;

grant select on public.profiles, public.event_settings to authenticated;
grant select, insert, update, delete on public.letters to authenticated;
grant select, insert on public.letter_reads to authenticated;
grant select, insert, update, delete
on public.entry_grants, public.entry_attempts to service_role;

grant select on public.profiles to service_role;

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
    and cardinality(string_to_array(object_name, '/')) = 3
    and exists (
      select 1
      from public.letters
      where id::text = split_part(object_name, '/', 2)
        and sender_id::text = split_part(object_name, '/', 1)
        and (
          sender_id = auth.uid()
          or (
            receiver_id = auth.uid()
            and photo_path = object_name
            and is_sealed
            and public.is_event_open()
          )
        )
    );
$$;

create or replace function public.can_manage_letter_photo(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.is_registered_user()
    and split_part(object_name, '/', 1) = auth.uid()::text
    and split_part(object_name, '/', 2) <> ''
    and split_part(object_name, '/', 3) <> ''
    and cardinality(string_to_array(object_name, '/')) = 3
    and exists (
      select 1
      from public.letters
      where id::text = split_part(object_name, '/', 2)
        and sender_id = auth.uid()
        and not public.is_event_open()
    );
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
      or cardinality(string_to_array(new.photo_path, '/')) <> 3 then
      raise exception 'photo_path must be sender_id/letter_id/filename';
    end;
  end;

  return new;
end;
$$;

create or replace function public.can_read_letter(target_letter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_registered_user()
    and exists (
      select 1
      from public.letters
      where id = target_letter_id
        and receiver_id = auth.uid()
        and is_sealed
        and public.is_event_open()
    );
$$;

revoke execute on function public.has_entry_grant(), public.is_registered_user(),
  public.can_read_letter(uuid), public.can_read_letter_photo(text),
  public.can_manage_letter_photo(text), public.is_event_open(),
  public.get_event_open_at()
from public, anon;
