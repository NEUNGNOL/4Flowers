# 권한 및 접근 제어 테스트 시나리오

테스트는 별도의 로컬 또는 테스트 Supabase 프로젝트에서만 실행한다. 실제 운영 데이터는 사용하지 않는다.

## 공통 설정

각 시나리오에서 JWT claim의 `session_id`를 설정한다.

```sql
begin;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","session_id":"test-session"}',
  true
);
select set_config(
  'request.jwt.claim.sub',
  '11111111-1111-4111-8111-111111111111',
  true
);
set local role authenticated;
commit;
```

테스트용 `entry_grants` 행도 생성한다.

```sql
insert into public.entry_grants (
  grant_token_hash,
  selected_profile_id,
  auth_uid,
  auth_session_id,
  expires_at,
  selected_at,
  bound_at
) values (
  repeat('a', 64),
  '11111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111',
  'test-session',
  now() + interval '1 day',
  now(),
  now()
);
```

테스트용 현재 시간과 이벤트 개봉 시간을 조정할 때는 별도 테스트 DB에서 `event_settings.open_at`을 변경한다.

## 테이블 권한

| 번호 | 시나리오 | 기대 결과 |
| --- | --- | --- |
| T01 | 비인증 사용자가 `profiles` 조회 | 0행 또는 권한 오류 |
| T02 | 세션 허가 행이 없는 인증 사용자가 조회 | 0행 |
| T03 | 등록된 사용자가 현재 session_id와 일치하는 허가 행으로 조회 | 5명 조회 |
| T04 | session_id가 다른 인증 사용자가 조회 | 0행 |
| T05 | 일반 사용자가 프로필 생성 또는 변경 | 권한 오류 |
| T06 | 일반 사용자가 이벤트 설정 변경 | 권한 오류 |
| T07 | 등록된 사용자가 본인 편지 임시 저장 | 성공 |
| T08 | 등록된 사용자가 본인에게 편지 작성 | CHECK 위반 |
| T09 | 동일 sender/receiver 조합을 다시 생성 | UNIQUE 위반 |
| T10 | 빈 내용으로 봉인 | CHECK 위반 |
| T11 | 빈 내용 임시 저장 | 성공 |
| T12 | 작성자가 개봉 전 본인 편지 수정 | 성공 |
| T13 | 수신자가 편지 내용 수정 | 권한 오류 |
| T14 | 작성자가 `sender_id` 또는 `receiver_id` 변경 | 트리거 또는 권한 오류 |
| T15 | 작성자가 개봉 전 본인 편지 삭제 | 성공 |
| T16 | 작성자가 개봉 후 편지 수정 또는 삭제 | 트리거 또는 권한 오류 |
| T17 | 수신자가 개봉 전 봉인 편지 조회 | 0행 |
| T18 | 수신자가 개봉 후 봉인 편지 조회 | 해당 편지 조회 |
| T19 | 수신자가 개봉 후 임시 저장 편지 조회 | 0행 |
| T20 | 작성자가 개봉 후 본인 편지 조회 | 성공 |
| T21 | 수신자가 최초 개봉 기록 생성 | 성공 |
| T22 | 수신자가 같은 편지의 개봉 기록을 다시 생성 | UNIQUE 위반 |
| T23 | 수신자가 `opened_at`을 과거 값으로 지정 | 서버 시간으로 덮어쓰기 |

## Storage 권한

| 번호 | 시나리오 | 기대 결과 |
| --- | --- | --- |
| S01 | 작성자가 `sender_id/letter_id/filename` 경로에 업로드 | 성공 |
| S02 | 다른 사용자가 해당 경로에 업로드 | 권한 오류 |
| S03 | 잘못된 경로 구조로 업로드 | 권한 오류 |
| S04 | 작성자가 개봉 전 사진 교체 | 성공 |
| S05 | 작성자가 개봉 후 사진 교체 또는 삭제 | 권한 오류 |
| S06 | 수신자가 개봉 전 사진 조회 | 권한 오류 |
| S07 | 수신자가 개봉 후 해당 편지 사진 조회 | 성공 |
| S08 | 수신자가 다른 편지의 사진 조회 | 권한 오류 |
| S09 | 5 MiB 초과 파일 업로드 | 버킷 제한 오류 |
| S10 | GIF 또는 비허용 MIME 업로드 | 버킷 제한 오류 |

## 검증 SQL 예시

### 본인에게 편지 작성 차단

```sql
insert into public.letters (sender_id, receiver_id, content)
values (
  '11111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111',
  '테스트'
);
```

예상 결과: `letters_sender_receiver_different` 위반.

### 봉인된 편지의 빈 내용 차단

```sql
insert into public.letters (
  sender_id,
  receiver_id,
  content,
  is_sealed
) values (
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
  '',
  true
);
```

예상 결과: `letters_sealed_requires_content` 위반.

### 개봉 기록 중복 차단

```sql
insert into public.letter_reads (letter_id, receiver_id)
values ('<LETTER_ID>', '22222222-2222-4222-8222-222222222222');
```

첫 실행은 성공하고 두 번째 실행은 기본키 중복 위반이어야 한다.

