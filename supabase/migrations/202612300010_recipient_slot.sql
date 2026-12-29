begin;

create or replace function public.normalize_letter_recipient()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  owner_id uuid;
begin
  if new.receiver_id is not null
    and new.receiver_slot_id is null then
    select id
    into new.receiver_slot_id
    from public.participant_slots
    where claimed_by = new.receiver_id;

    if found then
      new.receiver_id := null;
    end if;
  end if;

  if new.receiver_slot_id is not null then
    select claimed_by
    into owner_id
    from public.participant_slots
    where id = new.receiver_slot_id;

    if owner_id is not null
      and exists (
        select 1
        from public.letters
        where sender_id = new.sender_id
          and (
            receiver_id = owner_id
            or receiver_slot_id = new.receiver_slot_id
          )
          and id is distinct from new.id
      ) then
      raise exception 'Letter for this recipient already exists'
        using errcode = '23505';
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function public.normalize_letter_recipient()
from public, anon, authenticated;

drop trigger if exists letters_00_normalize_recipient
on public.letters;

create trigger letters_00_normalize_recipient
before insert or update on public.letters
for each row execute function public.normalize_letter_recipient();

commit;
