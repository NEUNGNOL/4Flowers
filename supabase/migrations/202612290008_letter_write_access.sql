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

drop policy if exists "registered users can read allowed letters" on public.letters;

create policy "registered users can read allowed letters"
on public.letters
for select
to authenticated
using (
  public.is_registered_user()
  and (
    sender_id = auth.uid()
    or (
      is_sealed
      and public.is_event_open()
      and (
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
    )
  )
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
            photo_path = object_name
            and is_sealed
            and public.is_event_open()
            and (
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
          )
        )
    );
$$;
