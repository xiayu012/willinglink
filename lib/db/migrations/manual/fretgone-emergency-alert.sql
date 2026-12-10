-- 紧急维修先发短信、两分钟没回再打电话（2026-12-10 jimmy）。一行 = 给某人发的一条派工短信。
-- called_at：打了电话（或已不需要打）的时间；result：accepted by text / declined by text / resolved before call。
create table if not exists fretgone.emergency_alert (
  token text primary key,
  plan_ref text not null references fretgone.emergency_plan (reference) on delete cascade,
  report_number integer not null,
  role text not null check (role in ('vendor', 'director')),
  position integer not null default 0,
  name text,
  phone text not null,
  consent_token text not null references fretgone.call_consent (token) on delete cascade,
  texted_at timestamptz not null default now(),
  called_at timestamptz,
  result text
);
create index if not exists emergency_alert_waiting on fretgone.emergency_alert (texted_at) where called_at is null and result is null;
create index if not exists emergency_alert_phone on fretgone.emergency_alert (phone, texted_at);
