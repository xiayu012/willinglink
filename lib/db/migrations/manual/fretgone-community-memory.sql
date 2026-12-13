-- 2026-12-13 小区档案：事实、现在认定的值、模型交出的动作。上线前的旧消息不回头记。
alter table fretgone.intake_message add column if not exists facts_at timestamptz;
update fretgone.intake_message set facts_at = now() where facts_at is null;
create table if not exists fretgone.community_fact (
  id bigserial primary key,
  community text not null,
  key text not null,
  value text not null,
  quote text,
  source text not null,
  certainty text not null,
  private boolean not null default true,
  message_id bigint,
  created_at timestamptz not null default now()
);
create index if not exists community_fact_community on fretgone.community_fact (community, id);
create table if not exists fretgone.community_profile (
  community text primary key,
  token text not null unique,
  profile jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists fretgone.community_action (
  id bigserial primary key,
  community text not null,
  kind text not null,
  detail text not null,
  message_id bigint,
  created_at timestamptz not null default now()
);
