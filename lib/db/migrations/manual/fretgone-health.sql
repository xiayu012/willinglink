-- 紧急维修链路自检（2026-12-11 jimmy）：心跳、每 6 小时的邮件演练、运维报警去重、短信 TEST 演练电话、每月体检。
create table if not exists fretgone.health_beat (
  name text primary key,
  at timestamptz not null default now()
);
create table if not exists fretgone.health_drill (
  id text primary key,
  sent_at timestamptz not null default now(),
  seen_at timestamptz,
  replied_at timestamptz,
  answer_seen_at timestamptz
);
create table if not exists fretgone.ops_alert (
  kind text not null,
  bucket text not null,
  detail text,
  sent_at timestamptz not null default now(),
  resolved_at timestamptz,
  primary key (kind, bucket)
);
create table if not exists fretgone.emergency_drill (
  token text primary key,
  plan_ref text not null references fretgone.emergency_plan (reference) on delete cascade,
  phone text not null,
  created_at timestamptz not null default now(),
  call_sid text,
  status text,
  seconds integer
);
create index if not exists emergency_drill_phone on fretgone.emergency_drill (phone, created_at);
alter table fretgone.emergency_plan add column if not exists checkin_at timestamptz;
