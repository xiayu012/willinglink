-- 2026-12-13 jimmy：业主直接打电话 / 发短信 / 发邮件报紧急维修。
alter table fretgone.emergency_plan add column if not exists address text;
create table if not exists fretgone.emergency_inbox (
  id bigserial primary key,
  channel text not null,            -- sms / voice / email / ask_others
  sender text not null,
  text text not null,
  reference text,                   -- 对上了哪个小区；空 = 还没对上
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
