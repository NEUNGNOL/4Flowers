create or replace function public.has_entry_grant()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(auth.jwt() ->> 'entry_grant', '') = 'true'
    and coalesce(auth.jwt() ->> 'entry_grant_expires_at', '') <> ''
    and (auth.jwt() ->> 'entry_grant_expires_at')::timestamptz > now();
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

create or replace function public.can_read_letter(target_letter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.letters
    where id = target_letter_id
      and receiver_id = auth.uid()
      and is_sealed
      and public.is_event_open()
  );
$$;

alter table public.profiles enable row level security;
alter table public.letters enable row level security;
alter table public.letter_reads enable row level security;
alter table public.event_settings enable row level security;

create policy "registered users can read profiles"
on public.profiles
for select
to authenticated
using (public.is_registered_user());

create policy "registered users can read allowed letters"
on public.letters
for select
to authenticated
using (
  public.is_registered_user()
  and (
    sender_id = auth.uid()
    or (
      receiver_id = auth.uid()
      and is_sealed
      and public.is_event_open()
    )
  )
);

create policy "registered sender can create draft or sealed letter"
on public.letters
for insert
to authenticated
with check (
  public.is_registered_user()
  and sender_id = auth.uid()
  and receiver_id <> sender_id
  and not public.is_event_open()
);

create policy "sender can edit letter before open"
on public.letters
for update
to authenticated
using (
  public.is_registered_user()
  and sender_id = auth.uid()
  and not public.is_event_open()
)
with check (
  public.is_registered_user()
  and sender_id = auth.uid()
  and not public.is_event_open()
);

create policy "sender can delete letter before open"
on public.letters
for delete
to authenticated
using (
  public.is_registered_user()
  and sender_id = auth.uid()
  and not public.is_event_open()
);

create policy "receiver can read own letter read record"
on public.letter_reads
for select
to authenticated
using (
  public.is_registered_user()
  and receiver_id = auth.uid()
);

create policy "receiver can record opened letter once"
on public.letter_reads
for insert
to authenticated
with check (
  public.is_registered_user()
  and receiver_id = auth.uid()
  and public.can_read_letter(letter_id)
);

create policy "registered users can read event settings"
on public.event_settings
for select
to authenticated
using (public.is_registered_user());

revoke execute on function public.has_entry_grant() from public;
revoke execute on function public.is_registered_user() from public;
revoke execute on function public.can_read_letter(uuid) from public;

grant execute on function public.has_entry_grant() to authenticated;
grant execute on function public.is_registered_user() to authenticated;
grant execute on function public.can_read_letter(uuid) to authenticated;

