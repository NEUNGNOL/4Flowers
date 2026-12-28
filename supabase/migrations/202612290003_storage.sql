insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
) values (
  'letter-photos',
  'letter-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
) on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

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
    and split_part(object_name, '/', 4) = ''
    and exists (
      select 1
      from public.letters
      where id::text = split_part(object_name, '/', 2)
        and sender_id = auth.uid()
        and not public.is_event_open()
    );
$$;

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
            receiver_id = auth.uid()
            and is_sealed
            and public.is_event_open()
          )
        )
    );
$$;

create policy "letter photos sender upload"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'letter-photos'
  and public.can_manage_letter_photo(name)
);

create policy "letter photos sender replace"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'letter-photos'
  and public.can_manage_letter_photo(name)
)
with check (
  bucket_id = 'letter-photos'
  and public.can_manage_letter_photo(name)
);

create policy "letter photos sender delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'letter-photos'
  and public.can_manage_letter_photo(name)
);

create policy "letter photos allowed read"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'letter-photos'
  and public.can_read_letter_photo(name)
);

revoke execute on function public.can_manage_letter_photo(text) from public;
revoke execute on function public.can_read_letter_photo(text) from public;

grant execute on function public.can_manage_letter_photo(text) to authenticated;
grant execute on function public.can_read_letter_photo(text) to authenticated;
