# 4 Flowers 데이터베이스 설계

## 관계도

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "id"
  AUTH_USERS ||--o| PARTICIPANT_SLOTS : "claimed_by"
  AUTH_USERS ||--o{ ENTRY_GRANTS : "auth_uid"
  PROFILES ||--o{ ENTRY_GRANTS : "selected_profile_id"
  PROFILES ||--o{ LETTERS : "sender"
  PROFILES ||--o{ LETTERS : "receiver"
  PARTICIPANT_SLOTS ||--o{ LETTERS : "receiver_slot"
  LETTERS ||--o| LETTER_READS : "letter_id"
  PROFILES ||--o{ LETTER_READS : "receiver"
  EVENT_SETTINGS ||--o{ LETTERS : "open_at 조회"
```

- `profiles.id`는 `auth.users.id`를 참조한다.
- `participant_slots.claimed_by`는 최초 등록한 `auth.users.id`를 참조한다.
- 미등록 사용자 수신자는 `letters.receiver_slot_id`로 식별한다.
- `letters.sender_id`와 `receiver_id`는 모두 `profiles.id`를 참조한다.
- 한 작성자와 한 수신자 조합은 하나의 편지만 가진다.
- `letter_reads.letter_id`는 기본키이며, 최초 개봉 기록만 보관한다.
- `event_settings`는 `id=1`인 단일 행이다. 편지와 외래키 관계는 없으며, 개봉 시간은 DB 함수로 조회한다.
- `entry_grants`는 공통 키 허가와 Auth 세션 바인딩을 저장한다.
- `entry_attempts`는 반복 요청 제한을 위해 IP 해시와 시도 시간을 저장한다.
- Storage의 `letter-photos` 객체는 `sender_id/letter_id/filename` 경로로 편지와 연결된다.

## 테이블

### profiles

등록된 5명의 고정 사용자 정보를 보관한다. 일반 사용자는 생성·수정할 수 없으며, 관리자 또는 서비스 역할로만 관리한다.

### letters

- 임시 저장은 `is_sealed=false` 상태로 지원한다.
- 봉인 시 `content`가 비어 있으면 안 된다.
- `sender_id`와 `receiver_id`는 수정할 수 없다.
- `photo_path`는 `sender_id/letter_id/filename` 형식을 따른다.
- 개봉 시간 이전에는 작성자만 수정·삭제할 수 있다.

### letter_reads

- `letter_id`가 기본키이므로 최초 개봉 기록만 생성된다.
- 서버 시간 `now()`로 `opened_at`을 덮어쓴다.
- 수신자만 자신의 개봉 기록을 조회할 수 있다.

### event_settings

- `open_at`은 기본값으로 `2026-12-31 22:00:00+09`를 사용한다.
- 운영자는 Supabase SQL 또는 관리자 작업으로 `open_at`을 수정할 수 있다.
- 모든 개봉 판단은 클라이언트 시간이 아닌 DB 서버 시간 `now()`를 사용한다.

### entry_grants

- 공통 키 허가 토큰의 SHA-256 해시만 저장한다.
- `selected_profile_id`는 이름 선택 후 설정된다.
- `auth_uid`와 `auth_session_id`는 OAuth 개인 인증 후 바인딩된다.
- `expires_at`은 공통 키 허가 단계에서 5분이며, Auth 세션 바인딩 후 30일로 갱신된다.
- RLS는 현재 Auth JWT의 `session_id`와 이 행의 `auth_session_id`를 비교한다.

### entry_attempts

- IP 주소 원문 대신 SHA-256 해시만 저장한다.
- `is_success`는 성공 요청 여부를 기록하며 기본값은 `false`다.
- 10분 동안 같은 IP 해시가 5회를 초과하면 요청을 차단한다.
- 요청 제한 집계는 실패 요청(`is_success=false`)만 포함한다.
- 일반 사용자에게는 직접 조회 정책을 부여하지 않는다.

### participant_slots

- 등록 가능한 슬롯은 최대 5개다.
- `claimed_by`는 Auth UID를 참조하며 UNIQUE 제약으로 한 계정당 한 슬롯만 허용한다.
- 슬롯 하나는 한 번만 등록할 수 있다.
- 미등록 친구 수신자는 이 슬롯을 통해 편지와 사진 소유권을 식별한다.

### participant_invites

- 개인별 초대 코드의 bcrypt 해시만 저장한다.
- 평문 초대 코드는 저장하지 않는다.
- 일반 사용자에게 직접 조회 또는 변경 정책을 부여하지 않는다.

### participant_registration_attempts

- Auth UID와 시도 시간을 기록한다.
- 서버는 10분 내 실패 횟수를 제한한다.
- 성공 및 실패 기록은 일반 사용자에게 공개하지 않는다.

## 데이터 제약

- 본인에게 편지 작성 불가
- `(sender_id, receiver_id)` 중복 불가
- 5명 초과 프로필 등록 불가
- 봉인된 편지의 내용 필수
- 개봉 시간 이후 편지 수정·삭제 차단
- 편지의 작성자·수신자 변경 차단
- 최초 개봉 기록만 허용
- 모든 시간 컬럼은 `timestamptz`

## Storage 관계

객체 경로는 다음 형식이다.

```text
letter-photos/{sender_id}/{letter_id}/{filename}
```

- 작성자는 개봉 전 자신의 편지에만 업로드·교체·삭제할 수 있다.
- 수신자는 개봉 이후에만 해당 편지의 사진을 조회할 수 있다.
- 버킷은 비공개이며 JPEG, PNG, WebP만 허용한다.
- 파일 크기 상한은 5 MiB이다.

