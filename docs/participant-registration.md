# 참가자 슬롯 및 초대 코드 운영 가이드

이 문서는 운영 Supabase 프로젝트에서 0007 마이그레이션을 적용한 뒤 사용할 템플릿이다. 실제 개인정보와 초대 코드는 저장소에 포함하지 않는다.

## 1. 슬롯 준비

1. `supabase/participant-registration.template.sql`의 자리 표시자를 실제 이름과 정보로 교체한다.
2. 실제 초대 코드는 SQL에서 난수로 생성한다.
3. SQL은 기본적으로 트랜잭션을 롤백한다. 출력된 초대 코드를 안전한 별도 채널로 전달한 뒤 운영용으로만 커밋한다.
4. 운영 환경에서는 꼭 백업과 검토 후 실행한다.

초대 코드 평문은 `participant_invites`에 저장하지 않는다. 템플릿은 `crypt(..., gen_salt('bf'))` 해시만 저장한다.

## 2. 운영 SQL 적용 순서

기존 운영 DB에 이미 0001~0006이 적용되어 있으므로 다음 순서만 추가한다.

```text
202612290007_participant_registration.sql
운영용 참가자 슬롯 및 초대 코드 템플릿
```

기존 마이그레이션은 수정하거나 재실행하지 않는다.

## 3. 초대 코드 전달

- 개인별로 별도 채널을 사용한다.
- 공개 채팅이나 Git 커밋에 초대 코드를 기록하지 않는다.
- 초대 코드는 등록 완료 후 재사용할 수 없다.
- 잘못 전달된 코드는 새 코드를 생성해 기존 해시를 교체하기 전에 해당 슬롯의 등록 상태를 확인한다.

## 4. 안전한 재발급

아직 사용되지 않은 슬롯에 대해서만 운영자가 해시를 교체한다.

```sql
update public.participant_invites
set code_hash = extensions.crypt('<NEW_RANDOM_CODE>', extensions.gen_salt('bf'))
where slot_id = '<UNCLAIMED_SLOT_ID>';
```

등록된 슬롯의 초대 코드는 재발급하지 않는다.

## 5. 확인

```sql
select
  id,
  name,
  claimed_by is not null as claimed,
  claimed_at
from public.participant_slots
order by created_at;
```

슬롯 수가 5개인지, `claimed_by` 중복이 없는지 확인한다.

