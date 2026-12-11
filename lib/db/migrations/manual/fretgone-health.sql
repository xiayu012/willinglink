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

-- 2026-12-11 jimmy："演练"是认知负担：去掉短信 TEST 演练，改成每月以董事会名义问修理公司「还接吗」。
create table if not exists fretgone.vendor_check (
  token text primary key,
  plan_ref text not null references fretgone.emergency_plan (reference) on delete cascade,
  vendor_name text,
  trade text,
  phone text,
  email text,
  phone_ok boolean,
  via text not null,
  asked_at timestamptz not null default now(),
  answer text check (answer in ('yes', 'no')),
  answered_at timestamptz
);
create index if not exists vendor_check_phone on fretgone.vendor_check (phone, asked_at) where answer is null;
alter table fretgone.emergency_plan add column if not exists vendor_ask_at timestamptz;
