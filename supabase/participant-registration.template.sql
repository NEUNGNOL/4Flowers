begin;

create temp table planned_participant_slots (
  name text primary key,
  birthday text,
  flower_name text,
  flower_meaning text,
  theme_color text,
  flower_asset text,
  invite_code text not null
);

insert into planned_participant_slots (
  name,
  birthday,
  flower_name,
  flower_meaning,
  theme_color,
  flower_asset,
  invite_code
) values
  ('<NAME_1>', '<MM-DD_1>', '<FLOWER_1>', '<MEANING_1>', '#000000', '<ASSET_1>', encode(extensions.gen_random_bytes(12), 'hex')),
  ('<NAME_2>', '<MM-DD_2>', '<FLOWER_2>', '<MEANING_2>', '#000000', '<ASSET_2>', encode(extensions.gen_random_bytes(12), 'hex')),
  ('<NAME_3>', '<MM-DD_3>', '<FLOWER_3>', '<MEANING_3>', '#000000', '<ASSET_3>', encode(extensions.gen_random_bytes(12), 'hex')),
  ('<NAME_4>', '<MM-DD_4>', '<FLOWER_4>', '<MEANING_4>', '#000000', '<ASSET_4>', encode(extensions.gen_random_bytes(12), 'hex')),
  ('<NAME_5>', '<MM-DD_5>', '<FLOWER_5>', '<MEANING_5>', '#000000', '<ASSET_5>', encode(extensions.gen_random_bytes(12), 'hex'));

insert into public.participant_slots (
  name,
  birthday,
  flower_name,
  flower_meaning,
  theme_color,
  flower_asset
)
select
  name,
  birthday,
  flower_name,
  flower_meaning,
  theme_color,
  flower_asset
from planned_participant_slots;

insert into public.participant_invites (slot_id, code_hash)
select
  slot.id,
  extensions.crypt(plan.invite_code, extensions.gen_salt('bf'))
from planned_participant_slots plan
join public.participant_slots slot
  on slot.name = plan.name
left join public.participant_invites invite
  on invite.slot_id = slot.id
where invite.slot_id is null;

select
  slot.name,
  plan.invite_code
from planned_participant_slots plan
join public.participant_slots slot
  on slot.name = plan.name;

rollback;
