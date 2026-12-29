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
  end if;

  new.opened_at := now();
  return new;
end;
$$;
