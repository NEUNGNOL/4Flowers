# Supabase 설정 가이드

이 문서는 로컬 마이그레이션 검토와 Supabase 대시보드 작업을 분리해서 설명한다. 실제 Supabase 프로젝트에는 임의로 배포하지 않는다.

## SQL 실행 순서

다음 파일을 파일명 순서대로 실행한다.

1. `supabase/migrations/202612290001_initial_schema.sql`
2. `supabase/migrations/202612290002_rls.sql`
3. `supabase/migrations/202612290003_storage.sql`
4. `supabase/migrations/202612290004_auth_grants.sql`
5. `supabase/migrations/202612290005_entry_attempt_success.sql`
6. `supabase/migrations/202612290007_participant_registration.sql`
7. `supabase/migrations/202612290008_letter_write_access.sql`
8. `supabase/migrations/202612290009_mailbox_reads.sql`

각 파일은 멱등성을 일부 보장하지만, 운영 DB에서는 반드시 백업과 검토 후 실행한다.

테스트 데이터는 테스트 환경에서만 실행한다.

Edge Function별 `verify_jwt` 설정은 루트 `supabase/config.toml`에 통합되어 있다.

운영 프로젝트에는 신규 마이그레이션 0007만 추가 적용한다. 기존 0001~0006은 수정하거나 재실행하지 않는다.

```powershell
$env:PGOPTIONS = '-c app.environment=test'
psql "<TEST_DATABASE_URL>" -f supabase/seed.test.sql
Remove-Item Env:PGOPTIONS
```

`seed.test.sql`은 `app.environment=test` 설정이 없으면 실행되지 않는다. 운영 DB에 실행하지 않는다.

## Supabase 대시보드에서 직접 해야 하는 작업

1. 새 Supabase 프로젝트를 준비한다.
2. Authentication → Users에서 가상 테스트 사용자 5명을 만든다. 실제 사용자 정보는 입력하지 않는다.
3. SQL Editor에서 위 마이그레이션 4개를 순서대로 실행한다.
4. 테스트 환경에서만 `seed.test.sql`을 실행한다.
5. Authentication에서 회원가입을 비활성화한다.
6. Google OAuth Provider를 설정한다.
7. Redirect URL에 `https://neungnol.github.io/4Flowers/`와 로컬 URL을 등록한다.
8. Edge Functions에 다음 6개를 배포한다.
   - `verify-entry-key`
   - `get-entry-users`
   - `select-entry-user`
   - `bind-entry-grant`
   - `get-registration-status`
   - `register-participant`
9. Edge Function Secret에 `ENTRY_KEY_SECRET`을 설정한다.
10. `event_settings`의 `open_at`을 필요한 값으로 수정한다.
11. Storage에서 `letter-photos`가 비공개 버킷이며 5 MiB 제한과 MIME 제한을 가지는지 확인한다.
12. 프로젝트 URL과 anon key만 프론트엔드 환경 변수에 입력한다.

service_role 키는 프론트엔드, GitHub Actions 변수, 브라우저 코드에 넣지 않는다. 관리자 작업은 Supabase Dashboard 또는 서버 환경에서만 수행한다.

## 인증 사전 설계

인증은 다음 순서로 분리한다.

```text
공통 입장 키 입력
  -> verify-entry-key Edge Function
  -> 서버 관리 entry_grants 행 생성
  -> 불투명 입장 허가 토큰 발급
  -> 본인 선택
  -> Google OAuth 개인 인증
  -> bind-entry-grant Edge Function
  -> Auth UID와 session_id 바인딩
  -> 서비스 접속
```

### 공통 입장 키 단계

- 클라이언트는 실제 입장 키를 소스에 보관하지 않는다.
- Edge Function은 서버 Secret `ENTRY_KEY_SECRET`과 입력값을 비교한다.
- 성공 시 무작위 불투명 토큰을 발급하고 DB에는 해시만 저장한다.
- 허가 토큰은 개인 인증 전 단계이며, Supabase Auth 세션이 아니다.

### 개인 인증 단계

- 본인 선택은 `get-entry-users`가 제공하는 5명 목록이다.
- 실제 개인 인증은 Supabase Auth Google OAuth로 수행한다.
- 공통 입장 키 허가와 개인 인증은 별도 단계로 유지한다.

### RLS와 클라이언트 우회 방지

- RLS는 `entry_grants.auth_uid`, `auth_session_id`, `selected_profile_id`를 확인한다.
- 현재 Auth JWT의 `session_id`와 서버 바인딩된 세션 ID가 일치해야 한다.
- RLS는 `auth.uid()`와 등록된 프로필을 함께 확인한다.
- `localStorage`, React state, URL 파라미터만으로는 접근할 수 없다.
- 공통 키 토큰은 다른 Auth 세션으로 전용할 수 없다.

## 프론트엔드 환경 변수

`.env.example`의 다음 값만 사용한다.

```text
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

실제 값은 `.env`에 넣는다. `.env`는 Git에서 제외된다.

## 미검증 사항

- 이 저장소에서는 실제 Supabase 프로젝트에 SQL을 실행하지 않았다.
- 실제 Supabase Auth 사용자 생성과 Google OAuth는 검증하지 않았다.
- 실제 Edge Function 배포와 Secret 설정은 검증하지 않았다.
- Storage 정책은 로컬/테스트 Supabase 프로젝트에서 실행 검증이 필요하다.
- `auth.identities` 스키마는 Supabase 버전에 따라 컬럼 차이가 있을 수 있으므로 테스트 DB에서 seed 실행을 확인해야 한다.

