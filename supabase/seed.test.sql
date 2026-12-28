\set ON_ERROR_STOP on

do $$
begin
  if coalesce(current_setting('app.environment', true), '') <> 'test' then
    raise exception 'seed.test.sql may only run when app.environment=test';
  end;
end;
$$;

begin;

insert into auth.users (
  id,
  aud,
  role,
  email,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
) values
  (
    '11111111-1111-4111-8111-111111111111',
    'authenticated',
    'authenticated',
    'test-user-1@example.invalid',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"테스트 사용자 1"}',
    now(),
    now()
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'authenticated',
    'authenticated',
    'test-user-2@example.invalid',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"테스트 사용자 2"}',
    now(),
    now()
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'authenticated',
    'authenticated',
    'test-user-3@example.invalid',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"테스트 사용자 3"}',
    now(),
    now()
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    'authenticated',
    'authenticated',
    'test-user-4@example.invalid',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"테스트 사용자 4"}',
    now(),
    now()
  ),
  (
    '55555555-5555-4555-8555-555555555555',
    'authenticated',
    'authenticated',
    'test-user-5@example.invalid',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"테스트 사용자 5"}',
    now(),
    now()
  )
on conflict (id) do update
set
  email = excluded.email,
  email_confirmed_at = excluded.email_confirmed_at,
  raw_app_meta_data = excluded.raw_app_meta_data,
  raw_user_meta_data = excluded.raw_user_meta_data,
  updated_at = now();

insert into auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
) values
  (
    'a1111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111',
    '{"sub":"11111111-1111-4111-8111-111111111111","email":"test-user-1@example.invalid","email_verified":true}',
    'email',
    'test-user-1@example.invalid',
    now(),
    now(),
    now()
  ),
  (
    'a2222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222222',
    '{"sub":"22222222-2222-4222-8222-222222222222","email":"test-user-2@example.invalid","email_verified":true}',
    'email',
    'test-user-2@example.invalid',
    now(),
    now(),
    now()
  ),
  (
    'a3333333-3333-4333-8333-333333333333',
    '33333333-3333-4333-8333-333333333333',
    '{"sub":"33333333-3333-4333-8333-333333333333","email":"test-user-3@example.invalid","email_verified":true}',
    'email',
    'test-user-3@example.invalid',
    now(),
    now(),
    now()
  ),
  (
    'a4444444-4444-4444-8444-444444444444',
    '44444444-4444-4444-8444-444444444444',
    '{"sub":"44444444-4444-4444-8444-444444444444","email":"test-user-4@example.invalid","email_verified":true}',
    'email',
    'test-user-4@example.invalid',
    now(),
    now(),
    now()
  ),
  (
    'a5555555-5555-4555-8555-555555555555',
    '55555555-5555-4555-8555-555555555555',
    '{"sub":"55555555-5555-4555-8555-555555555555","email":"test-user-5@example.invalid","email_verified":true}',
    'email',
    'test-user-5@example.invalid',
    now(),
    now(),
    now()
  )
on conflict (id) do update
set
  identity_data = excluded.identity_data,
  updated_at = now();

insert into public.profiles (
  id,
  name,
  birthday,
  flower_name,
  flower_meaning,
  theme_color,
  flower_asset
) values
  (
    '11111111-1111-4111-8111-111111111111',
    '테스트 사용자 1',
    '01-15',
    '수선화',
    '새로운 시작',
    '#C97E74',
    '/assets/flowers/test-1.svg'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    '테스트 사용자 2',
    '02-20',
    '제비꽃',
    '겸손한 사랑',
    '#8E78A8',
    '/assets/flowers/test-2.svg'
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    '테스트 사용자 3',
    '03-25',
    '튤립',
    '배려',
    '#D39A9A',
    '/assets/flowers/test-3.svg'
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    '테스트 사용자 4',
    '04-10',
    '데이지',
    '희망',
    '#D8C46D',
    '/assets/flowers/test-4.svg'
  ),
  (
    '55555555-5555-4555-8555-555555555555',
    '테스트 사용자 5',
    '05-30',
    '장미',
    '사랑',
    '#C96B73',
    '/assets/flowers/test-5.svg'
  )
on conflict (id) do update
set
  name = excluded.name,
  birthday = excluded.birthday,
  flower_name = excluded.flower_name,
  flower_meaning = excluded.flower_meaning,
  theme_color = excluded.theme_color,
  flower_asset = excluded.flower_asset;

commit;
