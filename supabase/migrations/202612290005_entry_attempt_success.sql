alter table public.entry_attempts
add column if not exists is_success boolean not null default false;

create index if not exists entry_attempts_ip_failure_time_idx
on public.entry_attempts (ip_hash, attempted_at desc)
where is_success = false;

