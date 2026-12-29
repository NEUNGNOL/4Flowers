# 인증 시스템 설계

## 방식 비교 및 선택

### Custom Access Token Hook

Custom Access Token Hook은 Auth JWT에 `entry_grant` claim을 추가할 수 있다. 하지만 공통 키 검증 직후에는 Auth 사용자가 없고, 공통 키 허가 토큰을 Auth 세션에 안전하게 연결하려면 별도 사용자 선택 정보와 세션 식별자 전달이 필요하다. Hook은 Auth 로그인 과정에서 실행되므로, 클라이언트가 조작한 선택 정보를 신뢰 근거로 사용하기 어렵고 구현이 복잡해진다.

### 서버 관리 세션 허가 테이블

서버 관리 테이블 방식은 다음 구조로 구현한다.

```text
공통 키 검증
  -> entry_grants 행 생성
  -> 불투명한 일회성 토큰 발급
  -> 이름 선택
  -> entry_grants.selected_profile_id 설정
  -> Google OAuth 개인 인증
  -> bind-entry-grant Edge Function
  -> auth.uid + auth.session_id와 grant 토큰 바인딩
  -> RLS가 entry_grants 행 확인
```

소규모 고정 사용자 서비스에서는 이 방식이 더 단순하고 명확하다. 공통 키 허가와 개인 Auth 세션을 서버에서 바인딩하며, RLS는 클라이언트가 수정할 수 없는 DB 행과 Auth JWT의 `session_id`를 확인한다.

공통 키 요청 제한은 성공 요청을 제외한 실패 요청만 집계한다. 성공 요청은 `entry_attempts.is_success=true`로 기록되며 실패 요청 집계에서 제외한다.

## Supabase CLI 함수 설정

함수별 인증 설정은 루트 `supabase/config.toml`에 통합한다.

- `verify-entry-key`, `get-entry-users`, `select-entry-user`: `verify_jwt=false`
- `bind-entry-grant`: `verify_jwt=true`

함수 폴더 내부의 개별 `config.toml`은 사용하지 않는다.

## 선택한 구조

- `entry_grants`: 공통 키 허가, 이름 선택, Auth 세션 바인딩 저장
- `entry_attempts`: IP 해시 기반 반복 요청 제한
- `verify-entry-key`: 로그인 전 호출 가능, `ENTRY_KEY_SECRET` 검증
- `get-entry-users`: 공통 키 허가 후 이름 목록 조회
- `select-entry-user`: 선택한 프로필을 허가 행에 저장
- `bind-entry-grant`: Auth JWT 검증 후 `auth.uid`와 `session_id` 바인딩
- RLS: `entry_grants`의 현재 Auth 세션과 프로필 일치 여부 확인

Custom Access Token Hook은 사용하지 않는다. Auth JWT claim을 신뢰 근거로 만들기 위해 Hook을 추가할 필요가 없다.

## 공통 키 검증

- 실제 정답은 `ENTRY_KEY_SECRET` Edge Function Secret에만 저장한다.
- 프론트엔드와 GitHub 저장소에는 실제 정답을 넣지 않는다.
- 입력값은 앞뒤 공백을 제거한다.
- 빈 문자열은 거부한다.
- 비교는 SHA-256 digest를 이용한 상수 시간 비교로 수행한다.
- IP 주소는 해시 후 `entry_attempts`에 저장한다.
- 10분 동안 같은 IP 해시가 5회를 초과하면 429를 반환한다.
- 성공 시 32바이트 무작위 토큰을 발급하고 해시만 DB에 저장한다.
- 공통 키 허가 토큰은 5분 후 만료된다.

오답과 잘못된 요청은 일반적인 오류 메시지를 사용한다.

## 이름 선택과 개인 인증

공통 키 검증 후에만 `get-entry-users`가 5명의 이름과 프로필 ID를 반환한다.

개인 인증은 Google OAuth를 사용한다. GitHub Pages에서 비밀번호를 직접 수집하지 않는다.

```text
사용자 이름 선택
  -> select-entry-user
  -> Google OAuth 리디렉션
  -> Supabase Auth 세션 생성
  -> bind-entry-grant
  -> auth.uid == selected_profile_id 확인
  -> Auth session_id 바인딩
```

`bind-entry-grant`는 Supabase Auth JWT를 검증하고, 현재 사용자 ID가 선택한 프로필과 일치하는지 확인한다. 다른 사용자 계정으로 로그인하면 바인딩이 거부된다.

`auth.users.id`와 `profiles.id`만 권한의 신뢰 근거로 사용한다. 클라이언트가 수정 가능한 `user_metadata`는 사용자 선택이나 접근 권한 판단에 사용하지 않는다.

## 세션 유지 및 만료

- Supabase Auth 세션은 브라우저에 유지하고 자동 갱신한다.
- 새로고침 시 Auth 세션을 복구한다.
- `entry_grants.expires_at`은 바인딩 후 30일로 설정한다.
- RLS는 현재 Auth JWT의 `session_id`와 바인딩된 `auth_session_id`가 일치하는지 확인한다.
- 로그아웃 시 Supabase 세션과 브라우저 저장값을 제거한다.
- 다른 브라우저 세션에서 같은 공통 키 토큰을 사용하려면 `auth_uid` 또는 `auth_session_id`가 달라서 거부된다.

## 운영 빌드 보호

- Mock 인증은 `import.meta.env.DEV`에서만 동적 로드된다.
- 운영 빌드에서는 Supabase Auth 서비스만 사용한다.
- Supabase URL 또는 anon key가 없으면 임의 로그인하지 않고 오류를 표시한다.
- 테스트 입장 키 `flower-test`와 가상 사용자 정보는 Mock 인증에만 존재한다.

