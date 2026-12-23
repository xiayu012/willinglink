-- 向政府部门调取公开记录的期限提醒（2026-12-23，workers/gmail/public-records.mjs）。
-- facts：部门名、房产、要的记录清单、本人落款，和部门哪天在线上写过信（wrote）。
create table if not exists fretgone.public_records_case (
  reference text primary key,
  owner_email text not null,
  state text not null,
  recipients text[] not null default '{}',
  facts jsonb not null default '{}'::jsonb,
  sent_on date not null,
  due_on date not null,
  stage text not null default 'asked' check (stage in ('asked', 'late', 'appealed', 'fee', 'closed')),
  next_step text,
  next_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists public_records_case_clock on fretgone.public_records_case (next_on) where stage <> 'closed';
