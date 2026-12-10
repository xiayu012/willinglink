-- 我们的 AI 打紧急电话之前的同意证据（2026-12-10）。
-- call_consent：一行 = 一个号码在一个紧急维修方案下、以某个身份（vendor / director）是否同意被我们的 AI 打电话。
--   requested_at：我们发出同意请求的时间；granted_at 为空 = 还没同意（不打）。
--   consent_text：对方点同意时页面上显示的原文（证据），ip / user_agent：点同意时的来源。
--   revoked_at / revoked_how：撤回（通话中按 9、邮件回 STOP CALLS、同意页上点停止）。
-- emergency_call：每通电话一行（依据哪条同意、结果），和同意记录一起是证据。
create table if not exists fretgone.call_consent (
  token text primary key,
  plan_ref text not null references fretgone.emergency_plan (reference) on delete cascade,
  role text not null check (role in ('vendor', 'director')),
  name text,
  email text not null,
  phone text not null,
  consent_text text not null,
  requested_at timestamptz not null default now(),
  granted_at timestamptz,
  ip text,
  user_agent text,
  revoked_at timestamptz,
  revoked_how text,
  unique (plan_ref, phone, role)
);

create table if not exists fretgone.emergency_call (
  token text primary key,
  plan_ref text not null references fretgone.emergency_plan (reference) on delete cascade,
  report_number integer not null,
  role text not null check (role in ('vendor', 'director')),
  position integer not null default 0,
  name text,
  phone text not null,
  consent_token text not null references fretgone.call_consent (token) on delete cascade,
  call_sid text,
  status text not null default 'placing',
  result text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists emergency_call_report on fretgone.emergency_call (plan_ref, report_number);

-- 供应商在电话里按 1 接单：网站只改库，收信程序的时钟发"已确认"邮件给业主。
alter table fretgone.emergency_report add column if not exists confirmed_via text;
alter table fretgone.emergency_report add column if not exists owner_told_at timestamptz;
