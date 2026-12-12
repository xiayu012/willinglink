-- 2026-12-12 业主打电话上报。
create table if not exists fretgone.emergency_phone_report (
  id bigserial primary key,
  reference text not null,
  caller text not null,
  what text not null,
  place text not null default '',
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
